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
    text: `I made you this little gift, and I hope it makes you smile.

Every petal here is a number, and I put every one of them there for you.`,
  },
  {
    title: "An invitation",
    text: `I hope when you're free, we can go out.

This also serves as my invitation, so just tell me when. Ikaw na bahala sa day, ako na bahala sa rest.`,
  },
  {
    title: "One last thing",
    text: `I just want you to know that I'm serious about what I feel for you.

And I'm sorry if minsan bigla na lang akong nawawala. It doesn't change how I feel about you.`,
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
