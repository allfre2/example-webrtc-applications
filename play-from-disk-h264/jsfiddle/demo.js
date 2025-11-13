// SPDX-FileCopyrightText: 2023 The Pion community <https://pion.ly>
// SPDX-License-Identifier: MIT

/* eslint-env browser */

// const server = 'wss://localhost:1234'
const server = 'ws://localhost:1234'
const sessionEndpoint = '/session'

const socket = new WebSocket(`${server}${sessionEndpoint}`);

socket.addEventListener('open', (event) => {
    console.log('WebSocket connection opened:', event);
});

socket.addEventListener('message', (event) => {
  console.log('Message received from server:', event.data);
  try {
    let remoteDescriptionBase64 = event.data;
    document.getElementById('remoteSessionDescription').innerHTML = remoteDescriptionBase64;
  } catch {
    console.error("error parsing remote description.");
  }
  document.getElementById('commandResponse').innerHTML = event.data;
});

socket.addEventListener('error', (event) => {
  console.error('WebSocket error:', event);
});

socket.addEventListener('close', (event) => {
    console.log('WebSocket connection closed:', event);
    if (event.wasClean) {
        console.log(`Connection closed cleanly, code=${event.code}, reason=${event.reason}`);
    } else {
        console.error('Connection died unexpectedly');
    }
});

const audioContext = new (window.AudioContext || window.webkitAudioContext)();

let pc = new RTCPeerConnection({
  iceServers: [
    {
      urls: 'stun:stun.l.google.com:19302'
    }
  ]
})
let log = msg => {
  document.getElementById('div').innerHTML += msg + '<br>'
}

pc.ontrack = function (event) {
  var el = document.createElement(event.track.kind)
  el.srcObject = event.streams[0] 
  el.autoplay = true
  el.controls = true

  if (event.track.kind === 'video') {
    document.getElementById('remoteVideos').appendChild(el)
  }
}

pc.oniceconnectionstatechange = e => log(pc.iceConnectionState)
pc.onicecandidate = event => {
  if (event.candidate === null) {
    document.getElementById('localSessionDescription').value = btoa(JSON.stringify(pc.localDescription))
    if (socket.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify(pc.localDescription));
    } else {
        console.warn('WebSocket is not open. Cannot send message.');
    }
  }
}

// Offer to receive 1 audio, and 1 video track
pc.addTransceiver('video', {'direction': 'sendrecv'})
pc.addTransceiver('audio', {'direction': 'sendrecv'})

pc.createOffer().then(d => pc.setLocalDescription(d)).catch(log)

window.startSession = () => {
  let sd = document.getElementById('remoteSessionDescription').value
  if (sd === '') {
    return alert('Session Description must not be empty')
  }

  try {
    pc.setRemoteDescription(JSON.parse(atob(sd)))
  } catch (e) {
    alert(e)
  }
}

function sendCommand() {
  let commandBuffer = document.getElementById("commandBuffer");
  let message = commandBuffer.value;

  if (socket.readyState === WebSocket.OPEN) {
      socket.send(message);
      console.log('Sent message:', message);
      commandBuffer.innerHTML = '';
      commandBuffer.value = '';
  } else {
      console.warn('WebSocket is not open. Cannot send message.');
  }
}