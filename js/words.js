// All the words in the gift. Edit these.

// Words under the bouquet, then under the portrait (one line on computers, two on phones)
const WORDS = [
  { wide: ["Hi Pres Lenggay <3"], phone: ["Hi Pres", "Lenggay <3"] },
  { wide: ["You look gorgeous"], phone: ["You look", "gorgeous"] },
];

// The three flying papers. They always open in this order,
// no matter which paper she taps first. Keep the ` marks around each text.
const MESSAGES = [
  {
    title: "Hi Pres Lenggay <3",
    text: `I made you this little gift, and I hope it makes you smile. Every petal is a tiny number, placed there with you in mind.

I hope you're enjoying your holidays. You deserve all the rest and happiness they bring.`,
  },
  {
    title: "A little invitation",
    text: `When you're free, and only if you'd like to, may I take you out sometime?

There's no rush and no pressure. I would just love to spend a little time with you, on any day that feels right for you.`,
  },
  {
    title: "One last thing",
    text: `I want you to know that I'm serious about how I feel about you.

I'm sorry for the times I suddenly disappear. My feelings for you are still the same.

Enjoy the rest of your holidays, Pres. Happy New Year!`,
  },
];

// The short instructions at the bottom of the screen
const HINTS = {
  bouquet: "Drag to scatter, tap to open",
  first: "Tap the moving envelope to see the message",
  more: "Tap the next envelope",
  last: "Tap the last envelope",
  back: "Back to the bouquet",
};
