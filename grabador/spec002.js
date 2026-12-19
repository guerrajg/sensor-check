/* SPEC 002 */
const Spec002 = {
  DEGREES_TO_RADIANS: Math.PI / 180,
  MS_TO_NS: 1e6,

  /* BUILD */
  build(events, info) {
    const firstTime = events[0].time;
    const samples = [];
    let sawAccelerometer = false;
    let sawGyroscope = false;

    events.forEach(event => {
      const timestampNs = Math.round((event.time - firstTime) * Spec002.MS_TO_NS);

      if (event.accel) {
        samples.push({
          type: 'accelerometer',
          timestampNs,
          value: Spec002.accelerometerValue(event.accel, info.invert),
        });
        sawAccelerometer = true;
      }
      if (event.gyro) {
        samples.push({
          type: 'gyroscope',
          timestampNs,
          value: Spec002.gyroscopeValue(event.gyro),
        });
        sawGyroscope = true;
      }
    });

    const sensors = [];
    if (sawAccelerometer) {
      sensors.push({ kind: 'ACCELEROMETER', origin: SPEC_GUESSES.sensorOrigin });
    }
    if (sawGyroscope) {
      sensors.push({ kind: 'GYROSCOPE', origin: SPEC_GUESSES.sensorOrigin });
    }

    return {
      schemaVersion: 1,
      metadata: {
        sessionId: 'web-' + new Date().toISOString().replace(/[:.]/g, '-'),
        deviceModel: info.deviceName,
        platform: info.platform,
        protocol: info.protocol,
        synthetic: false,
        preprocessingNotes: Spec002.notes(info),
        droppedSampleCount: null,
      },
      sensors,
      samples,
    };
  },

  /* VALUES */
  accelerometerValue(accel, invert) {
    const sign = invert ? -1 : 1;
    return { x: accel.x * sign, y: accel.y * sign, z: accel.z * sign };
  },

  gyroscopeValue(gyro) {
    const k = Spec002.DEGREES_TO_RADIANS;
    return { x: gyro.x * k, y: gyro.y * k, z: gyro.z * k };
  },

  /* NOTES */
  notes(info) {
    return [
      'Recorded in a web browser (DeviceMotion API). Values may be rate-limited, rounded or filtered by the browser or OS.',
      'Timestamps: DeviceMotionEvent.timeStamp, rebased to the first event, converted from ms to ns.',
      'Gyroscope: rotationRate converted from deg/s to rad/s, mapped beta to x, gamma to y, alpha to z. Handedness not verified.',
      info.invert
        ? 'Accelerometer: all axes sign-inverted to get +g on Z when screen up.'
        : 'Accelerometer: no sign change.',
      'Browser: ' + info.userAgent,
    ].join(' ');
  },

  /* TEXT OUTPUT */
  toText(doc) {
    const top = JSON.stringify({
      schemaVersion: doc.schemaVersion,
      metadata: doc.metadata,
      sensors: doc.sensors,
    }, null, 2);

    const opening = top.slice(0, top.lastIndexOf('}')).trimEnd();
    const lines = doc.samples.map(sample => '    ' + JSON.stringify(sample));

    return opening + ',\n  "samples": [\n' + lines.join(',\n') + '\n  ]\n}\n';
  },
};
