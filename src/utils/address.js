/**
 * Helper utility to determine if an address is within the Umbraj delivery area.
 * Validates either a full address string or an address details object.
 *
 * @param {string|object} address - The address string or address detail object.
 * @returns {boolean} True if the address is in Umbraj, false otherwise.
 */
export const isAddressInUmbraj = (address) => {
  if (!address) return false;
  
  if (typeof address === "string") {
    const lower = address.toLowerCase();
    return lower.includes("umbraj") || lower.includes("415109");
  }
  
  // If it's an object (e.g. from savedAddresses database)
  const fields = [
    address.flat,
    address.street,
    address.landmark,
    address.city,
    address.pincode
  ];
  
  return fields.some((f) => {
    if (!f) return false;
    const lower = String(f).toLowerCase();
    return lower.includes("umbraj") || lower.includes("415109");
  });
};
