/* Things you may want to change after posting. Everything else is in the in-game Settings. */
const CONFIG = {
  // Free public message relays that carry picks between the phones and the main screen.
  // The game uses all of them at once, so it keeps working when one is down.
  // Messages are encrypted before they leave the device.
  relays: [
    'wss://broker.emqx.io:8084/mqtt',
    'wss://broker.hivemq.com:8884/mqtt',
    'wss://test.mosquitto.org:8081/mqtt'
  ],
  // Leave empty. The QR codes use whatever address the page is opened from.
  siteUrl: ''
};
