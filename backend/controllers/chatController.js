const db = require("../models");
const Message = db.Message;
const User = db.User;
const Op = db.Sequelize.Op;
const multer = require('multer');
const path = require('path');
const fs = require('fs');


// Configure multer storage for chat attachments
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const dir = path.join(__dirname, '../uploads/chat');
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
        cb(null, dir);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const ext = path.extname(file.originalname);
        cb(null, uniqueSuffix + ext);
    }
});

const upload = multer({
    storage,
    limits: { fileSize: 20 * 1024 * 1024 } // 20MB
});

const uploadAttachment = upload.single('attachment');

// Get users with whom the current user can chat
exports.getUsers = async (req, res) => {
    try {
        const users = await User.findAll({
            where: {
                id: { [Op.ne]: req.userId },
                isActive: true
            },
            attributes: ['id', 'name', 'role']
        });
        res.status(200).send(users);
    } catch (err) {
        res.status(500).send({ message: err.message });
    }
};

// Get chat history with a specific user
exports.getHistory = async (req, res) => {
    try {
        const otherUserId = req.params.userId;
        const currentUserId = req.userId;

        const messages = await Message.findAll({
            where: {
                [Op.or]: [
                    { senderId: currentUserId, receiverId: otherUserId },
                    { senderId: otherUserId, receiverId: currentUserId }
                ]
            },
            include: [{
                model: Message,
                as: 'replyTo',
                attributes: ['id', 'content', 'attachmentUrl', 'attachmentType']
            }],
            order: [['createdAt', 'ASC']]
        });

        res.status(200).send(messages);
    } catch (err) {
        res.status(500).send({ message: err.message });
    }
};

// Send a message
exports.sendMessage = async (req, res) => {
    uploadAttachment(req, res, async (err) => {
        if (err) return res.status(400).send({ message: err.message });

        try {
            const { receiverId, content, replyToId } = req.body;
            const senderId = req.userId;

            const payload = {
                senderId,
                receiverId,
                content: content || '',
                replyToId: replyToId || null
            };

            if (req.file) {
                payload.attachmentUrl = `/uploads/chat/${req.file.filename}`;
                payload.attachmentType = req.file.mimetype;
            }

            const message = await Message.create(payload);

            const fullMessage = await Message.findByPk(message.id, {
                include: [{
                    model: Message,
                    as: 'replyTo',
                    attributes: ['id', 'content', 'attachmentUrl', 'attachmentType']
                }]
            });

            // Emit through socket if available
            const io = req.app.get('io');
            if (io) {
                io.to(receiverId.toString()).emit('receive_message', fullMessage);
            }

            res.status(201).send(fullMessage);

        } catch (err) {
            res.status(500).send({ message: err.message });
        }
    });
};


// Mark messages as read
exports.markRead = async (req, res) => {
    try {
        const senderId = req.params.senderId;
        const receiverId = req.userId;

        await Message.update(
            { isRead: true },
            {
                where: {
                    senderId: senderId,
                    receiverId: receiverId,
                    isRead: false
                }
            }
        );

        res.status(200).send({ message: "Messages marked as read" });
    } catch (err) {
        res.status(500).send({ message: err.message });
    }
};

// Create a new group chat
exports.createGroup = async (req, res) => {
    try {
        const { name, description, userIds } = req.body;
        const createdBy = req.userId;

        const group = await db.Group.create({
            name,
            description,
            createdBy
        });

        // Add creator and selected users as members
        const members = [createdBy, ...(userIds || [])];
        const uniqueMembers = [...new Set(members)];

        await Promise.all(uniqueMembers.map(userId => 
            db.GroupMember.create({
                groupId: group.id,
                userId: userId
            })
        ));

        res.status(201).send(group);
    } catch (err) {
        res.status(500).send({ message: err.message });
    }
};

// Get groups current user belongs to
exports.getGroups = async (req, res) => {
    try {
        const groups = await db.Group.findAll({
            include: [{
                model: db.User,
                as: 'members',
                where: { id: req.userId },
                attributes: ['id']
            }],
            order: [['createdAt', 'DESC']]
        });
        res.status(200).send(groups);
    } catch (err) {
        res.status(500).send({ message: err.message });
    }
};

// Get history for a group
exports.getGroupHistory = async (req, res) => {
    try {
        const groupId = req.params.groupId;
        const messages = await Message.findAll({
            where: { groupId },
            include: [
                {
                    model: User,
                    as: 'sender',
                    attributes: ['id', 'name']
                },
                {
                    model: Message,
                    as: 'replyTo',
                    attributes: ['id', 'content', 'attachmentUrl', 'attachmentType']
                }
            ],
            order: [['createdAt', 'ASC']]
        });

        res.status(200).send(messages);
    } catch (err) {
        res.status(500).send({ message: err.message });
    }
};

// Send message to group
exports.sendGroupMessage = async (req, res) => {
    uploadAttachment(req, res, async (err) => {
        if (err) return res.status(400).send({ message: err.message });

        try {
            const { groupId, content, replyToId } = req.body;
            const senderId = req.userId;

            const payload = {
                senderId,
                groupId,
                content: content || '',
                replyToId: replyToId || null
            };

            if (req.file) {
                payload.attachmentUrl = `/uploads/chat/${req.file.filename}`;
                payload.attachmentType = req.file.mimetype;
            }

            const message = await Message.create(payload);

            const fullMessage = await Message.findByPk(message.id, {
                include: [
                    {
                        model: User,
                        as: 'sender',
                        attributes: ['id', 'name']
                    },
                    {
                        model: Message,
                        as: 'replyTo',
                        attributes: ['id', 'content', 'attachmentUrl', 'attachmentType']
                    }
                ]
            });

            // Emit to group via socket
            const io = req.app.get('io');
            if (io) {
                io.to(`group_${groupId}`).emit('receive_group_message', fullMessage);
            }

            res.status(201).send(fullMessage);

        } catch (err) {
            res.status(500).send({ message: err.message });
        }
    });
};

