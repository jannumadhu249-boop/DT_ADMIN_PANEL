
/**
 * dateUtils.js
 * Standardized Date Formatting for Dollar Tax Admin.
 * Date Format: MM/DD/YYYY
 */

const isValidDate = (date) =>
  date instanceof Date && !Number.isNaN(date.getTime());

export function formatDate(dateInput, fallback = '—') {
  if (!dateInput) return fallback;

  if (typeof dateInput === 'string') {
    const trimmed = dateInput.trim();

    if (!trimmed || ['—', 'N/A'].includes(trimmed)) {
      return fallback;
    }

    // Already MM/DD/YYYY
    if (/^\d{2}\/\d{2}\/\d{4}$/.test(trimmed)) {
      return trimmed;
    }

    // YYYY-MM-DD or UTC midnight ISO (YYYY-MM-DDT00:00:00.000Z): preserve calendar date without timezone shift
    const ymdMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})(?:T00:00:00(?:\.\d+)?Z)?$/i);

    if (ymdMatch) {
      const [, year, month, day] = ymdMatch;
      const check = new Date(
        Number(year),
        Number(month) - 1,
        Number(day)
      );

      if (
        check.getFullYear() === Number(year) &&
        check.getMonth() === Number(month) - 1 &&
        check.getDate() === Number(day)
      ) {
        return `${month}/${day}/${year}`;
      }

      return fallback;
    }
  }

  const date =
    dateInput instanceof Date ? dateInput : new Date(dateInput);

  if (!isValidDate(date)) {
    return fallback;
  }

  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const year = date.getFullYear();

  return `${month}/${day}/${year}`;
}

export function formatDateTime(dateInput, fallback = '—') {
  if (!dateInput) return fallback;

  const date =
    dateInput instanceof Date ? dateInput : new Date(dateInput);

  if (!isValidDate(date)) {
    return fallback;
  }

  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const year = date.getFullYear();

  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');

  return `${month}/${day}/${year} ${hours}:${minutes}`;
}

// export function formatDateTimeIST(dateInput, fallback = '—') {
//   if (!dateInput) return fallback;

//   const date =
//     dateInput instanceof Date ? dateInput : new Date(dateInput);

//   if (!isValidDate(date)) {
//     return fallback;
//   }

//   return new Intl.DateTimeFormat('en-US', {
//     timeZone: 'Asia/Kolkata',
//     month: '2-digit',
//     day: '2-digit',
//     year: 'numeric',
//     hour: '2-digit',
//     minute: '2-digit',
//     hour12: true,
//   }).format(date);
// }


export function formatDateTimeIST(dateInput, fallback = '—') {
  if (!dateInput) return fallback;

  const date = new Date(dateInput);

  if (isNaN(date.getTime())) return fallback;

  // Keep the original UTC date
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');

  // Convert only the time to IST
  const istTime = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hour24: true,
  }).format(date);

  return `${month}/${day}/${year} ${istTime}`;
}


// export function formatDateTimeIST(dateInput, fallback = '—') {
//   if (!dateInput) return fallback;

//   const date = new Date(dateInput);

//   if (isNaN(date.getTime())) return fallback;

//   // Preserve original date and time from API (UTC)
//   const month = String(date.getUTCMonth() + 1).padStart(2, '0');
//   const day = String(date.getUTCDate()).padStart(2, '0');
//   const year = date.getUTCFullYear();

//   let hours = date.getUTCHours();
//   const minutes = String(date.getUTCMinutes()).padStart(2, '0');

//   const period = hours >= 12 ? 'PM' : 'AM';

//   hours = hours % 12 || 12;

//   const formattedHours = String(hours).padStart(2, '0');

//   return `${month}/${day}/${year} ${formattedHours}:${minutes} ${period}`;
// }
