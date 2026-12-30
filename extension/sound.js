// Plays your own music for a theme, over and over, in the part of the extension nobody sees. So it goes on from one page of
// the site to the next. background.js says when. The app does the same with Music.kt.
(function () {
  'use strict';
  let audio = null, playing = '', address = '', timer = 0;
  function forget() {
    if (audio) audio.pause();
    if (address) URL.revokeObjectURL(address);
    audio = null;
    playing = address = '';
  }
  /**
   * @param sound {id, at: when you picked the file, volume: 0 to 100, from: seconds}, or {away: true} once no page of the site is in
   * front. That waits a moment, because it is the same when you go from one page to another. {stop: true} is the button.
   */
  async function sound({ sound }) {
    clearTimeout(timer);
    if (sound.away || sound.stop) {
      const pause = () => { const from = audio?.currentTime || 0; forget(); Shell.tell({ silent: { from } }); };
      if (sound.stop) pause(); else timer = setTimeout(pause, 1500);
      return true;
    }
    if (playing !== sound.id + sound.at) {
      forget();
      const file = await Shell.music.get(sound.id).catch(() => null);
      if (!file) return false;
      playing = sound.id + sound.at;
      address = URL.createObjectURL(file);
      audio = new Audio(address);
      audio.loop = true;
      if (sound.from > 0) audio.currentTime = sound.from;
    }
    audio.volume = Math.max(0, Math.min(1, sound.volume / 100));
    return audio.play().then(() => true, () => false);
  }
  Shell.work.sound = sound;
})();
