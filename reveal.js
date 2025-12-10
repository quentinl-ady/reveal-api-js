import fetch from 'node-fetch';
import crypto from 'crypto';

const baseUrl = 'https://balanceplatform-api-test.adyen.com/bcl/v2';
const apiKey = '';
const paymentInstrumentId = '';

async function revealCard() {
  try {
    const publicKeyResponse = await fetch(
      `${baseUrl}/publicKey?purpose=panReveal`,
      {
        method: 'GET',
        headers: {
          'x-api-key': apiKey,
          'content-type': 'application/json',
        },
      }
    );

    const publicKeyData = await publicKeyResponse.json();
    const publicKey = publicKeyData.publicKey;

    const aesKey = crypto.randomBytes(32);

    const publicKeyPem = `-----BEGIN PUBLIC KEY-----\n${publicKey}\n-----END PUBLIC KEY-----`;
    const encryptedKey = crypto.publicEncrypt(
      {
        key: publicKeyPem,
        padding: crypto.constants.RSA_PKCS1_PADDING,
      },
      aesKey
    );

    const encryptedKeyHex = encryptedKey.toString('hex');

    const revealResponse = await fetch(
      `${baseUrl}/paymentInstruments/reveal`,
      {
        method: 'POST',
        headers: {
          'x-api-key': apiKey,
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          paymentInstrumentId: paymentInstrumentId,
          encryptedKey: encryptedKeyHex,
        }),
      }
    );

    const revealData = await revealResponse.json();
    console.log('Card reveal :', revealData);

        if (revealData.encryptedData) {
          const encryptedBuffer = Buffer.from(revealData.encryptedData, 'hex');

          const iv = Buffer.alloc(16, 0);
          const decipher = crypto.createDecipheriv('aes-256-cbc', aesKey, iv);
          decipher.setAutoPadding(true);

          let decrypted = decipher.update(encryptedBuffer, null, 'utf8');
          decrypted += decipher.final('utf8');

          console.log('Decrypted PAN / sensitive data:', decrypted);
        }

  } catch (err) {
    console.error('Error revealing card:', err);
  }
}

revealCard();
