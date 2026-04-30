export const validateJSON = (value, rules) => {
  const messages = [];

  try {
    JSON.parse(value);
  } catch (e) {
    if (value) {
      messages.push(rules.type.message || "The input must be valid JSON.");
    }
  }

  return messages;
};
