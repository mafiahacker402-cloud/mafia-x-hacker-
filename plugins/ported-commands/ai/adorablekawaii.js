const axios = require('axios');
const { writeFile, unlink } = require('fs').promises;
const path = require('path');
const { tmpdir } = require('os');
const config = require('../../../config');

module.exports = {
  name: 'adorablekawaii',
  aliases: ['adorable_kawaii'],
  category: 'ai',
  description: 'Generate AI image in adorable kawaii style',
  usage: '.adorablekawaii <prompt>',
  
  async execute(sock, msg, args, extra) {
    const { reply, react, from } = extra;
    try {
      if (!args.length) return reply(`❌ Please provide a prompt.\n\nExample: ${this.usage}`);
      await react('⏳');
      const prompt = args.join(' ');
      const style = 'adorable_kawaii';
      const look = `${prompt}, ${style.replace(/_/g, ' ')} style`;
      const apiUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(look)}?width=1024&height=1024&nologo=true`;
      const response = await axios({ method: 'get', url: apiUrl, responseType: 'arraybuffer', timeout: 90000 });
      const imageBuffer = Buffer.from(response.data);
      const tempFile = path.join(tmpdir(), `${config.BOT_NAME}_${Date.now()}.png`);
      await writeFile(tempFile, imageBuffer);
      await sock.sendMessage(from, { image: { url: tempFile }, caption: `🎨 *Prompt:* ${prompt}\n✨ *Style:* Adorable Kawaii\n🧠 *Powered by ${config.BOT_NAME} AI*` }, { quoted: msg });
      await unlink(tempFile).catch(() => {});
      await react('✅');
    } catch (error) {
      await reply(`❌ Failed: ${error.message}`);
      await react('❌');
    }
  }
};
