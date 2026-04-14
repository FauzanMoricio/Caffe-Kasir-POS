const pool = require('../config/db');

const logAction = async (userId, action, entityType, entityId, description) => {
    try {
        await pool.query(
            'INSERT INTO audit_logs (user_id, action, entity_type, entity_id, description) VALUES ($1, $2, $3, $4, $5)',
            [userId, action, entityType, entityId, description]
        );
    } catch (err) {
        console.error('Audit log error:', err.message);
    }
};

module.exports = logAction;
