/* Starter categories. Edit them in Settings > Categories, or here to change what everyone starts with. */
const DEFAULT_CATEGORIES = `
Primary colors: Red, Yellow, Blue
Pizza toppings: Pepperoni, Pineapple, Mushroom, Extra cheese
Ice cream flavors: Chocolate, Vanilla, Strawberry, Mint, Mango
Superpowers: Flying, Invisibility, Super speed, Mind reading
Pets: Dog, Cat, Fish, Bird, Hamster, Rabbit
Seasons: Spring, Summer, Autumn, Winter
Fast food: Burger, Fries, Fried chicken, Tacos, Hot dog
Breakfast: Eggs, Pancakes, Cereal, Fried rice
Drinks: Water, Soda, Juice, Coffee, Milk tea
Sports: Basketball, Football, Volleyball, Tennis, Swimming
Movie genres: Comedy, Horror, Action, Romance, Animation
Fruits: Apple, Banana, Mango, Grapes, Watermelon, Strawberry
Rock paper scissors: Rock, Paper, Scissors
Planets: Mercury, Venus, Mars, Jupiter, Saturn, Neptune
School subjects: Math, Science, History, Art, PE
Transportation: Car, Bicycle, Train, Airplane, Boat
Days off: Beach day, Movie marathon, Shopping, Sleeping in
Card suits: Hearts, Diamonds, Clubs, Spades
Musical instruments: Guitar, Piano, Drums, Violin
Jungle animals: Lion, Tiger, Elephant, Monkey, Snake
Sea creatures: Shark, Dolphin, Octopus, Whale, Turtle
Mythical creatures: Dragon, Unicorn, Mermaid, Phoenix
Chocolate or: Chocolate, Candy
Coin toss: Heads, Tails
Weather: Sunny, Rainy, Windy, Snowy
Places to live: Big city, Small town, Beach house, Mountain cabin
Things in a bag: Phone, Wallet, Keys, Umbrella, Snacks
Social media: Watching videos, Posting, Commenting, Just scrolling
Desserts: Cake, Donut, Cookie, Pie, Brownie
Lucky numbers: 1, 3, 7, 8, 9
Party roles: The dancer, The singer, The eater, The early sleeper
Excuses for being late: Traffic, Overslept, Forgot, My pet did it
Desert island item: Knife, Lighter, Boat, Phone, Pillow
Time machine: Dinosaurs, Ancient Egypt, The 1980s, Year 3000
Halloween costumes: Ghost, Witch, Vampire, Zombie, Pumpkin
Christmas things: Santa, Reindeer, Snowman, Christmas tree, Presents
Holidays: Christmas, New Year, Halloween, Valentine's Day, Easter
Shoes: Sneakers, Sandals, Boots, Slippers
Vowels: A, E, I, O, U
Emergency contact: Mom, Best friend, Sibling, Nobody
`;
const LIMITS = { name: 60, opt: 32, minOpts: 2, maxOpts: 9 };
const cleanText = (s, n) => String(s).replace(/\s+/g, ' ').trim().slice(0, n);
function parseCategories(text) {
  const good = [], bad = [];
  text.split('\n').forEach((raw, i) => {
    let line = raw.trim(); if (!line) return;
    const on = !line.startsWith('#'); if (!on) line = line.slice(1).trim();
    const at = line.indexOf(':'), name = cleanText(line.slice(0, Math.max(at, 0)), LIMITS.name);
    const opts = [...new Set(line.slice(at + 1).split(',').map(o => cleanText(o, LIMITS.opt)).filter(Boolean))];
    if (!name || opts.length < LIMITS.minOpts || opts.length > LIMITS.maxOpts) bad.push(i + 1); else good.push({ name, opts, on });
  });
  return { good, bad };
}
const categoriesToText = list => list.map(c => `${c.on ? '' : '# '}${c.name}: ${c.opts.join(', ')}`).join('\n');
