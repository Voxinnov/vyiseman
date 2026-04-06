const jwt = require("jsonwebtoken");
const db = require("../models");
const User = db.User;
const Role = db.Role;

verifyToken = (req, res, next) => {
    let token = req.headers["x-access-token"];

    if (!token) {
        return res.status(403).send({ message: "No token provided!" });
    }

    jwt.verify(token, process.env.JWT_SECRET, async (err, decoded) => {
        if (err) {
            return res.status(401).send({ message: "Unauthorized!" });
        }
        req.userId = decoded.id;
        req.userRole = decoded.role;
        req.organizationId = decoded.organizationId;
        req.isSuperAdmin = decoded.isSuperAdmin;

        // 1. Skip subscription check for Super Admins
        if (req.isSuperAdmin) {
            return next();
        }

        // 2. Check Subscription/Organization Validity
        if (req.organizationId) {
            try {
                const org = await db.Organization.findByPk(req.organizationId);
                if (!org || org.status !== 'Active') {
                    return res.status(403).send({ 
                        message: "Your organization account is inactive or suspended. Please contact Administration.",
                        code: "ORG_SUSPENDED"
                    });
                }

                if (org.expiryDate && new Date(org.expiryDate) < new Date()) {
                    return res.status(403).send({ 
                        message: "Your subscription has expired. Please contact Administration to renew your coupon.",
                        code: "SUBSCRIPTION_EXPIRED"
                    });
                }
            } catch (error) {
                return res.status(500).send({ message: "Error validating subscription" });
            }
        }
        
        next();
    });
};

isAdmin = async (req, res, next) => {
    try {
        // If they are literally "admin" role
        if (req.userRole && req.userRole.toLowerCase() === "admin") {
            return next();
        }

        // If their role has "*" permission
        const user = await User.findByPk(req.userId, {
            include: [{ model: Role, as: 'user_role' }]
        });

        if (user && user.user_role && user.user_role.permissions?.includes('*')) {
            return next();
        }

        res.status(403).send({ message: "Require Admin Role or Full Permissions!" });
    } catch (error) {
        res.status(500).send({ message: error.message });
    }
};

isSuperAdmin = async (req, res, next) => {
    try {
        const user = await User.findByPk(req.userId);
        if (user && user.isSuperAdmin) {
            next();
            return;
        }
        res.status(403).send({ message: "Require Super Admin Role!" });
    } catch (error) {
        res.status(500).send({ message: error.message });
    }
};

hasPermission = (permission) => {
    return async (req, res, next) => {
        try {
            if (req.userRole && req.userRole.toLowerCase() === "admin") {
                return next();
            }

            const user = await User.findByPk(req.userId, {
                include: [{ model: Role, as: 'role' }]
            });

            if (!user || !user.role) {
                return res.status(403).send({ message: "No role assigned to user!" });
            }

            const perms = user.role.permissions || [];
            if (perms.includes('*') || perms.includes(permission)) {
                return next();
            }

            res.status(403).send({ message: `Require ${permission} permission!` });
        } catch (error) {
            res.status(500).send({ message: error.message });
        }
    };
};

const authJwt = {
    verifyToken: verifyToken,
    isAdmin: isAdmin,
    isSuperAdmin: isSuperAdmin,
    hasPermission: hasPermission
};

module.exports = authJwt;
