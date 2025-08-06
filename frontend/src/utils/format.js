// Formatting utilities for the entire application
export const formatDate = (dateString) => {
  if (!dateString) return 'N/A';
  const options = { year: 'numeric', month: 'short', day: 'numeric' };
  return new Date(dateString).toLocaleDateString(undefined, options);
};

export const formatName = (firstName, lastName) => {
  return [firstName, lastName].filter(Boolean).join(' ') || 'Anonymous';
};

export const formatCurrency = (amount) => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD'
  }).format(amount);
};

export const truncateText = (text, length = 50) => {
  return text.length > length ? `${text.substring(0, length)}...` : text;
};


export const formatHash = (hash, length = 8) => {
  if (!hash) return 'N/A';
  return `${hash.substring(0, length)}...${hash.substring(hash.length - length)}`;
};

export const calculateAge = (dateString) => {
  if (!dateString) return 'N/A';
  const birthDate = new Date(dateString);
  const diff = Date.now() - birthDate.getTime();
  const ageDate = new Date(diff);
  return Math.abs(ageDate.getUTCFullYear() - 1970);
};