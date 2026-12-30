/**
 * Song Downloader - .song / .play / .music / .yta
 * Uses plugins/utils/ytdl.js, with SoundCloud as backup when YouTube blocks the server.
 */
const yts = require('yt-search');
const { downloadYoutube } = require('../../utils/ytdl');
const { downloadSoundcloud } = require('../../utils/soundcloud');
const { toAudio } = require('../../utils/converter');

module.exports = {
  name: 'song',
  aliases: ['play', 'music', 'yta'],
  category: 'media',
  description: 'Download audio from YouTube',
  usage: '.song <song name or YouTube link>',

  async execute(sock, msg, args) {
    const chatId = msg.key.remoteJid;
    try {
      const text = args.join(' ').trim();
      if (!text) {
        return await sock.sendMessage(chatId, { text: 'Usage: .play <song name or YouTube link>' }, { quoted: msg });
      }

      let videoUrl = '';
      let title = '';
      let thumbnail = '';

      if (/youtube\.com|youtu\.be/i.test(text)) {
        videoUrl = text;
      } else {
        const search = await yts(text);
        if (!search || !search.videos || !search.videos.length) {
          return await sock.sendMessage(chatId, { text: '❌ No results found.' }, { quoted: msg });
        }
        const v = search.videos[0];
        videoUrl = v.url; title = v.title; thumbnail = v.thumbnail;
        if (v.seconds && v.seconds > 1200) {
          return await sock.sendMessage(chatId, { text: '❌ Ye gana bohat lamba ha (20 min se zyada). Koi chota choose karein.' }, { quoted: msg });
        }
      }

      if (thumbnail) {
        await sock.sendMessage(chatId, { image: { url: thumbnail }, caption: `🎵 *${title}*\n⏳ Downloading...` }, { quoted: msg }).catch(() => {});
      } else {
        await sock.sendMessage(chatId, { text: `⏳ Downloading *${title || 'your song'}*...` }, { quoted: msg });
      }

      let res;
      try {
        res = await downloadYoutube(videoUrl, 'audio');
      } catch (ytError) {
        // YouTube link diya ho to us video ka naam nikal kar SoundCloud par dhoondo
        let query = text;
        if (/youtube\.com|youtu\.be/i.test(text)) {
          const id = (text.match(/(?:v=|youtu\.be\/|shorts\/)([\w-]{11})/) || [])[1];
          query = id ? (await yts({ videoId: id }).catch(() => null))?.title : '';
        }
        if (!query) throw ytError;
        // Pehle YouTube ka sahi naam (user ki spelling se SoundCloud par aksar 0 result aate hain)
        const clean = String(title || '').split('|')[0].replace(/[([].*?[)\]]/g, '').trim();
        if (clean && clean !== query) res = await downloadSoundcloud(clean).catch(() => null);
        if (!res) res = await downloadSoundcloud(query);
        title = res.title;
      }
      const finalTitle = res.title || title || 'song';

      let audioBuffer = res.buffer;
      let mime = 'audio/mp4'; // convert na ho saka to original (m4a) isi type mein jata hai
      try {
        const mp3 = await toAudio(res.buffer, 'mp4');
        if (mp3 && mp3.length > 0) { audioBuffer = mp3; mime = 'audio/mpeg'; }
      } catch (e) {
        console.error('[song] ffmpeg convert failed, sending original:', e.message);
      }

      await sock.sendMessage(chatId, {
        audio: audioBuffer,
        mimetype: mime,
        fileName: `${finalTitle.replace(/[^\w\s-]/g, '').trim() || 'song'}.${mime === 'audio/mpeg' ? 'mp3' : 'm4a'}`,
        ptt: false,
      }, { quoted: msg });
    } catch (err) {
      console.error('Song command error:', err.message);
      await sock.sendMessage(chatId, { text: `❌ Song download nahi ho saka: ${String(err.message || '').split('\n')[0].slice(0, 300)}` }, { quoted: msg });
    }
  },
};
