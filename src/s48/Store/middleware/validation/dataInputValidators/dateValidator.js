export const validateDate = (value, rules) => {
  const messages = [];
  const isDateValid = dateString => !isNaN(Date.parse(dateString));

  if (!isDateValid(value) && value) {
    messages.push(rules.type.message);
  } else {
    const dateValue = new Date(value);
    if (rules.greaterthan && dateValue <= new Date(rules.greaterthan.value)) {
      messages.push(rules.greaterthan.message);
    }

    if (rules.lessthan && dateValue >= new Date(rules.lessthan.value)) {
      messages.push(rules.lessthan.message);
    }

    if (rules.range) {
      const minRange = new Date(rules.range.min);
      const maxRange = new Date(rules.range.max);
      if (!(dateValue >= minRange && dateValue <= maxRange)) {
        messages.push(rules.range.message);
      }
    }
  }

  return messages;
};
