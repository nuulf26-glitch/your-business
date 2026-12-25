export const WEBSITE_FONTS = ['Georgia','Arial','Verdana','Trebuchet MS','Inter','DM Sans','Playfair Display','Montserrat','Poppins','Roboto','Open Sans','Lato','Tahoma','Geeza Pro','Noto Naskh Arabic','Noto Sans Arabic','Helvetica','Times New Roman'];
export function websiteFontStack(font, arabic = false) {
  const name = WEBSITE_FONTS.includes(font) ? font : 'Arial';
  const serif = ['Georgia','Times New Roman','Playfair Display','Noto Naskh Arabic'].includes(name);
  const fallback = arabic ? (serif ? '"Noto Naskh Arabic", "Geeza Pro", Tahoma' : '"Noto Sans Arabic", "Geeza Pro", Tahoma') : (serif ? 'Georgia' : 'Arial');
  return `"${name}", ${fallback}, ${serif ? 'serif' : 'sans-serif'}`;
}
