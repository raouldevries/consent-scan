/* Cookies visible to JavaScript, localStorage and sessionStorage. HttpOnly
   cookies are not here; read them from Set-Cookie headers. */
() => {
  const cookies = document.cookie.split(';').map(s => s.trim()).filter(Boolean).map(s => {
    const i = s.indexOf('=');
    const name = i < 0 ? s : s.slice(0, i);
    const value = i < 0 ? '' : s.slice(i + 1);
    return { name, len: value.length, preview: value.slice(0, 60) };
  });
  const dump = st => Object.keys(st).map(k => ({ key: k, preview: String(st.getItem(k)).slice(0, 80) }));
  return { url: location.href, cookies, localStorage: dump(localStorage), sessionStorage: dump(sessionStorage) };
}
