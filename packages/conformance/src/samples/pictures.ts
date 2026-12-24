const picture = (body: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="480" height="360" viewBox="0 0 480 360">${body}</svg>`)}`;

export const landscapePicture = picture(
  '<path fill="#9fd3f5" d="M0 0h480v360H0z"/><circle cx="350" cy="90" r="46" fill="#ffd45c"/><path fill="#4c8f6b" d="M0 260 130 110l120 150 80-90 150 130v60H0z"/><path fill="#2f6b4f" d="M0 310l160-80 130 70 190-50v110H0z"/>',
);

export const chartPicture = picture(
  '<path fill="#f4f1fb" d="M0 0h480v360H0z"/><path fill="#7a5cd6" d="M60 220h60v90H60zM150 160h60v150h-60zM240 190h60v120h-60zM330 80h60v230h-60z"/>',
);
