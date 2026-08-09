// All keywords lowercase — descriptions are lowercased before matching.
const KEYWORDS = {
  Food: ['swiggy', 'zomato', 'blinkit', 'bigbasket', 'food'],
  Transport: ['uber', 'ola', 'rapido', 'petrol', 'transport'],
  Income: ['salary', 'freelance', 'dividend', 'income'],
  Entertainment: ['netflix', 'youtube', 'bookmyshow', 'spotify', 'entertainment'],
  Shopping: ['amazon', 'flipkart', 'hm', 'myntra', 'shopping'],
  Bills: ['electricity', 'water', 'airtel', 'rent', 'bills'],
  Health: ['medical', 'pharmacy', 'gym', 'health'],
};

export const CATEGORIES = Object.keys(KEYWORDS);

export default function categorize(description = '') {
  const desc = String(description).toLowerCase();

  for (const [category, words] of Object.entries(KEYWORDS)) {
    if (words.some((word) => desc.includes(word))) {
      return category;
    }
  }

  return 'Other';
}