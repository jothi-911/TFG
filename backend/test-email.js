const nodemailer = require('nodemailer');
const dotenv = require('dotenv');
dotenv.config();

const transporter = nodemailer.createTransport({
  host: 'smtp.gmail.com',
  port: 465,
  secure: true,
  auth: {
    user: 'ananyashar24@gmail.com',
    pass: 'triacxextcvezxmz',
  },
});

async function test() {
  try {
    let info = await transporter.sendMail({
      from: '"Test" <ananyashar24@gmail.com>',
      to: "ananyashar24@gmail.com", 
      subject: "Test Mail",
      text: "Test email from nodemailer",
    });
    console.log("Message sent: %s", info.messageId);
  } catch (error) {
    console.error("Error sending email:", error);
  }
}
test();
