/* STATE */
const State = {
  doc: null,
  timer: null,
};


/* ELEMENTS */
const enableButton = document.getElementById('enableButton');
const sensorMessage = document.getElementById('sensorMessage');
const deviceName = document.getElementById('deviceName');
const platformSelect = document.getElementById('platformSelect');
const protocolInput = document.getElementById('protocolInput');
const invertCheckbox = document.getElementById('invertCheckbox');
const startButton = document.getElementById('startButton');
const stopButton = document.getElementById('stopButton');
const statusMessage = document.getElementById('statusMessage');
const statCount = document.getElementById('statCount');
const statRate = document.getElementById('statRate');
const statDuration = document.getElementById('statDuration');
const statGap = document.getElementById('statGap');
const validationMessage = document.getElementById('validationMessage');
const errorList = document.getElementById('errorList');
const downloadButton = document.getElementById('downloadButton');


/* DISPLAY */
function buildPlatformOptions() {
  SPEC_GUESSES.platforms.forEach(platform => {
    const option = document.createElement('option');
    option.value = platform;
    option.textContent = platform;
    platformSelect.appendChild(option);
  });
}

function showStats() {
  const stats = Recorder.stats();
  statCount.textContent = stats.count;
  statRate.textContent = stats.hz.toFixed(1) + ' Hz';
  statDuration.textContent = stats.seconds.toFixed(1) + ' s';
  statGap.textContent = stats.maxGapMs.toFixed(1) + ' ms';
}

function showValidation(errors) {
  errorList.innerHTML = '';

  if (errors.length === 0) {
    validationMessage.textContent = TEXTS.fileValid;
    downloadButton.disabled = false;
    return;
  }

  validationMessage.textContent = TEXTS.fileInvalid;
  errors.forEach(error => {
    const item = document.createElement('li');
    item.textContent = TEXTS.validation[error.code] + ': ' + error.where;
    errorList.appendChild(item);
  });
  downloadButton.disabled = true;
}

function clearResult() {
  State.doc = null;
  validationMessage.textContent = '';
  errorList.innerHTML = '';
  downloadButton.disabled = true;
}


/* SENSORS */
async function enableSensors() {
  const answer = await Recorder.requestPermission();

  if (answer === 'unsupported') {
    sensorMessage.textContent = TEXTS.noSensorSupport;
    return;
  }
  if (answer !== 'granted') {
    sensorMessage.textContent = TEXTS.permissionDenied;
    return;
  }

  enableButton.hidden = true;
  sensorMessage.textContent = TEXTS.sensorsActive;
  startButton.disabled = false;
}


/* RECORDING */
function startRecording() {
  if (deviceName.value.trim() === '') {
    statusMessage.textContent = TEXTS.needName;
    return;
  }

  clearResult();
  Recorder.start(invertCheckbox.checked);
  startButton.disabled = true;
  stopButton.disabled = false;
  State.timer = setInterval(refreshStatus, CONFIG.statusRefreshMs);
}

function refreshStatus() {
  const elapsed = (performance.now() - Recorder.startedAt) / 1000;
  statusMessage.textContent = TEXTS.recording + Math.floor(elapsed) + ' s';
  showStats();

  if (elapsed >= CONFIG.maxSeconds) {
    finishRecording(TEXTS.limitReached);
  }
}

function finishRecording(message) {
  clearInterval(State.timer);
  Recorder.stop();
  startButton.disabled = false;
  stopButton.disabled = true;
  showStats();

  if (Recorder.events.length < CONFIG.minEvents) {
    statusMessage.textContent = TEXTS.noData;
    return;
  }

  statusMessage.textContent = message;
  buildFile();
}


/* FILE */
function buildFile() {
  const info = {
    deviceName: deviceName.value.trim(),
    platform: platformSelect.value,
    protocol: protocolInput.value.trim(),
    invert: Recorder.invertAtStart,
    userAgent: navigator.userAgent,
  };

  State.doc = Spec002.build(Recorder.events, info);
  showValidation(Validator.check(State.doc));
}

function downloadFile() {
  const blob = new Blob([Spec002.toText(State.doc)], { type: 'application/json' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = State.doc.metadata.sessionId + '.json';
  link.click();
}


/* EVENTS */
enableButton.addEventListener('click', enableSensors);
startButton.addEventListener('click', startRecording);
stopButton.addEventListener('click', () => finishRecording(TEXTS.stopped));
downloadButton.addEventListener('click', downloadFile);


/* START */
buildPlatformOptions();
