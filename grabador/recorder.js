/* RECORDER */
const Recorder = {
  events: [],
  recording: false,
  invertAtStart: false,
  startedAt: 0,

  /* PERMISSION */
  async requestPermission() {
    if (typeof DeviceMotionEvent === 'undefined') {
      return 'unsupported';
    }
    if (typeof DeviceMotionEvent.requestPermission === 'function') {
      return await DeviceMotionEvent.requestPermission();
    }
    return 'granted';
  },

  /* START AND STOP */
  start(invert) {
    Recorder.events = [];
    Recorder.invertAtStart = invert;
    Recorder.startedAt = performance.now();
    Recorder.recording = true;
    window.addEventListener('devicemotion', Recorder.handleMotion);
  },

  stop() {
    Recorder.recording = false;
    window.removeEventListener('devicemotion', Recorder.handleMotion);
  },

  /* CAPTURE */
  handleMotion(event) {
    if (!Recorder.recording) {
      return;
    }

    const a = event.accelerationIncludingGravity;
    const r = event.rotationRate;
    const accel = a && a.x !== null ? { x: a.x, y: a.y, z: a.z } : null;
    const gyro = r && r.alpha !== null ? { x: r.beta, y: r.gamma, z: r.alpha } : null;

    if (!accel && !gyro) {
      return;
    }
    Recorder.events.push({ time: event.timeStamp, accel, gyro });
  },

  /* STATS */
  stats() {
    const times = Recorder.events.map(event => event.time);
    const count = times.length;
    if (count < 2) {
      return { count, seconds: 0, hz: 0, maxGapMs: 0 };
    }

    const seconds = (times[count - 1] - times[0]) / 1000;
    let maxGapMs = 0;
    for (let i = 1; i < count; i++) {
      maxGapMs = Math.max(maxGapMs, times[i] - times[i - 1]);
    }

    return {
      count,
      seconds,
      hz: seconds > 0 ? (count - 1) / seconds : 0,
      maxGapMs,
    };
  },
};
