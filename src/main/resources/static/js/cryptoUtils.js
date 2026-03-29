const crypto = require('crypto');
const bcrypt = require('bcrypt');

const ALGORITHM = 'aes-256-cbc';
const SECRET_KEY = crypto.scryptSync('mySecretPassword', 'salt', 32);
const IV = Buffer.alloc(16, 0);

function encrypt(text) {
    if (!text) return text;
    const cipher = crypto.createCipheriv(ALGORITHM, SECRET_KEY, IV);
    let encrypted = cipher.update(text, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    return encrypted;
}

function decrypt(text) {
    if (!text) return text;
    try {
        const decipher = crypto.createDecipheriv(ALGORITHM, SECRET_KEY, IV);
        let decrypted = decipher.update(text, 'hex', 'utf8');
        decrypted += decipher.final('utf8');
        return decrypted;
    } catch (e) {
        console.error('Decryption failed:', e);
        return text;
    }
}

async function hashPassword(password) {
    const saltRounds = 10;
    return await bcrypt.hash(password, saltRounds);
}

async function comparePassword(password, hash) {
    return await bcrypt.compare(password, hash);
}

module.exports = {
    encrypt,
    decrypt,
    hashPassword,
    comparePassword
};
