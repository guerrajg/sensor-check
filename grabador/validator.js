/* VALIDATOR */
const Validator = {

  /* RULES */
  topKeys: ['schemaVersion', 'metadata', 'sensors', 'samples'],
  metadataKeys: [
    'sessionId', 'deviceModel', 'platform', 'protocol',
    'synthetic', 'preprocessingNotes', 'droppedSampleCount',
  ],
  textKeys: ['sessionId', 'deviceModel', 'platform', 'protocol', 'preprocessingNotes'],
  sensorKeys: ['kind', 'origin'],
  sampleKeys: ['type', 'timestampNs', 'value'],
  axisKeys: ['x', 'y', 'z'],
  typeByKind: {
    ACCELEROMETER: 'accelerometer',
    GYROSCOPE: 'gyroscope',
    MAGNETOMETER: 'magnetometer',
  },

  /* MAIN CHECK */
  check(doc) {
    const errors = [];
    const report = (code, where) => errors.push({ code, where });

    Validator.checkKeys(doc, Validator.topKeys, 'document', report);
    if (doc.schemaVersion !== 1) {
      report('badVersion', 'schemaVersion');
    }

    Validator.checkMetadata(doc.metadata, report);
    const declaredTypes = Validator.checkSensors(doc.sensors, report);
    Validator.checkSamples(doc.samples, declaredTypes, report);
    return errors;
  },

  /* KEYS */
  checkKeys(object, allowedKeys, where, report) {
    Object.keys(object).forEach(key => {
      if (!allowedKeys.includes(key)) {
        report('unknownField', where + '.' + key);
      }
    });
    allowedKeys.forEach(key => {
      if (!(key in object)) {
        report('missingField', where + '.' + key);
      }
    });
  },

  /* METADATA */
  checkMetadata(metadata, report) {
    Validator.checkKeys(metadata, Validator.metadataKeys, 'metadata', report);

    Validator.textKeys.forEach(key => {
      if (typeof metadata[key] !== 'string') {
        report('badMetadata', 'metadata.' + key);
      }
    });
    if (typeof metadata.synthetic !== 'boolean') {
      report('badMetadata', 'metadata.synthetic');
    }

    const dropped = metadata.droppedSampleCount;
    if (dropped !== null && !(Number.isInteger(dropped) && dropped >= 0)) {
      report('badDropCount', 'metadata.droppedSampleCount');
    }
  },

  /* SENSORS */
  checkSensors(sensors, report) {
    const declaredTypes = new Set();
    const seenKinds = new Set();

    sensors.forEach((sensor, index) => {
      const where = 'sensors[' + index + ']';
      Validator.checkKeys(sensor, Validator.sensorKeys, where, report);

      if (!(sensor.kind in Validator.typeByKind)) {
        report('unknownKind', where + '.kind');
      } else if (seenKinds.has(sensor.kind)) {
        report('duplicateSensor', where);
      } else {
        declaredTypes.add(Validator.typeByKind[sensor.kind]);
      }
      seenKinds.add(sensor.kind);

      if (typeof sensor.origin !== 'string' || sensor.origin === '') {
        report('badOrigin', where + '.origin');
      }
    });

    return declaredTypes;
  },

  /* SAMPLES */
  checkSamples(samples, declaredTypes, report) {
    let previousTime = 0;

    samples.forEach((sample, index) => {
      const where = 'samples[' + index + ']';
      Validator.checkKeys(sample, Validator.sampleKeys, where, report);

      if (!declaredTypes.has(sample.type)) {
        report('undeclaredSensor', where + '.type');
      }

      if (!Number.isInteger(sample.timestampNs) || sample.timestampNs < 0) {
        report('badTimestamp', where + '.timestampNs');
      } else {
        if (sample.timestampNs < previousTime) {
          report('decreasingTime', where + '.timestampNs');
        }
        previousTime = sample.timestampNs;
      }

      const value = sample.value || {};
      Validator.axisKeys.forEach(axis => {
        if (!Number.isFinite(value[axis])) {
          report('badValue', where + '.value.' + axis);
        }
      });
    });
  },
};
