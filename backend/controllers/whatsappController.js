const db = require('../models');
const Lead = db.Lead;
const FollowUp = db.FollowUp;
const User = db.User;

// Verify Webhook for WhatsApp API (Meta Cloud API, Twilio, 360dialog)
exports.verifyWebhook = (req, res) => {
    // This example follows Meta's WhatsApp Cloud API
    const mode = req.query['hub.mode'];
    const token = req.query['hub.verify_token'];
    const challenge = req.query['hub.challenge'];

    const VERIFY_TOKEN = process.env.WHATSAPP_VERIFY_TOKEN || 'vyise_wa_token';

    if (mode && token) {
        if (mode === 'subscribe' && token === VERIFY_TOKEN) {
            console.log('WEBHOOK_VERIFIED');
            return res.status(200).send(challenge);
        } else {
            return res.sendStatus(403);
        }
    }
    
    // Fallback for providers like Twilio that don't need GET verification
    return res.sendStatus(200);
};

// Handle incoming webhook data
exports.receiveMessage = async (req, res) => {
    const body = req.body;
    try {
        // Meta WhatsApp Cloud API format usually has "object: 'whatsapp_business_account'"
        if (body.object === 'whatsapp_business_account') {
            const entries = body.entry || [];
            for (let entry of entries) {
                const changes = entry.changes || [];
                for (let change of changes) {
                    const value = change.value;
                    if (value && value.messages && value.messages.length > 0) {
                        const message = value.messages[0];
                        const from = message.from; // Sender's phone number
                        const msgBody = message.text ? message.text.body : 'Media/Interactive Message';
                        const phoneNumberID = value.metadata.phone_number_id;

                        console.log(`Incoming message from ${from}: ${msgBody}`);

                        // 1. Check if Lead already exists
                        let lead = await Lead.findOne({ where: { phone: from }});
                        
                        // 2. Automatically create Lead if it doesn't exist
                        if (!lead) {
                            // Find an agent/staff to assign
                            let assignee = await User.findOne({ where: { roleId: 2 } }); // Try assigning to a staff member
                            if (!assignee) assignee = await User.findOne({ where: { roleId: 1 } }); // Fallback to admin

                            let nameFallback = from;
                            if (from.length > 4) {
                                nameFallback = from.substring(from.length - 4);
                            }

                            lead = await Lead.create({
                                name: 'WhatsApp User ' + nameFallback,
                                phone: from,
                                source: 'WhatsApp',
                                status: 'New',
                                assignedTo: assignee ? assignee.id : null,
                                remarks: 'Auto-created from WhatsApp webhook'
                            });
                        }

                        // 3. Keep track of conversations via FollowUps
                        await FollowUp.create({
                            title: 'WhatsApp message received',
                            remarks: msgBody,
                            leadId: lead.id,
                            nextFollowUpDate: new Date()
                        });

                        // 4. Trigger Automated Response
                        await sendWhatsAppMessage(phoneNumberID, from, "Thank you for contacting! Our agent will respond to you shortly.");
                    }
                }
            }
            return res.sendStatus(200);
        } else if (body.SmsMessageSid) {
            // Twilio format handling
            const from = (body.From || "").replace('whatsapp:', '');
            const msgBody = body.Body;

            let lead = await Lead.findOne({ where: { phone: from }});
            if (!lead) {
                let assignee = await User.findOne({ where: { roleId: 2 } });
                
                let nameFallback = from;
                if (from.length > 4) {
                    nameFallback = from.substring(from.length - 4);
                }

                lead = await Lead.create({
                    name: 'WhatsApp User ' + nameFallback,
                    phone: from,
                    source: 'WhatsApp',
                    status: 'New',
                    assignedTo: assignee ? assignee.id : null,
                    remarks: 'Auto-created from Twilio WhatsApp'
                });
            }

            await FollowUp.create({
                title: 'WhatsApp message received',
                remarks: msgBody,
                leadId: lead.id,
                nextFollowUpDate: new Date()
            });

            // Twilio Automated Response
            console.log("Send Twilio automated response");
            // sendTwilioMessage(from, "Thank you for contacting! An agent will reach out soon.");

            return res.status(200).send('<Response></Response>'); 
        } else {
            // Other provider formats
            return res.sendStatus(404);
        }
    } catch (err) {
        console.error("Error processing WhatsApp webhook:", err);
        return res.sendStatus(500);
    }
};

async function sendWhatsAppMessage(phoneNumberID, recipientPhone, messageText) {
    const token = process.env.WHATSAPP_API_TOKEN;
    if (!token) {
        console.log("WHATSAPP_API_TOKEN not set. Skipping auto-reply.");
        return;
    }

    try {
        const url = `https://graph.facebook.com/v17.0/${phoneNumberID}/messages`;
        
        const payload = {
            messaging_product: "whatsapp",
            to: recipientPhone,
            text: { body: messageText }
        };

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            const err = await response.text();
            console.error("Failed to send WhatsApp message:", err);
        } else {
            console.log(`Auto-reply sent successfully to ${recipientPhone}`);
        }
    } catch (e) {
        console.error("Exception in sendWhatsAppMessage:", e);
    }
}
