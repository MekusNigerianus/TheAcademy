// Original locally bundled environment paintings. No runtime network service.
// The URL resolves correctly from a GitHub Pages repository subdirectory.
export const ENVIRONMENT_FILES=Object.freeze({
 Academy:'academy.webp','Dojo Village':'dojo-village.webp','Cyber City':'cyber-city.webp',
 'Sky Isles':'sky-isles.webp','Star Forge':'star-forge.webp'
});
export const THEMES=Object.freeze(Object.keys(ENVIRONMENT_FILES));
export function environmentURL(theme){
 const file=Object.hasOwn(ENVIRONMENT_FILES,theme)?ENVIRONMENT_FILES[theme]:ENVIRONMENT_FILES.Academy;
 return new URL('./environments/'+file,import.meta.url).href;
}
