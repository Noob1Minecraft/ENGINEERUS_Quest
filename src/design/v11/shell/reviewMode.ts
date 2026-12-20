export type ReviewMode = { mock: boolean; debug: boolean };
export function reviewMode(dev: boolean, hostname: string, search: string): ReviewMode {
 const params=new URLSearchParams(search);
 const mock=dev&&['localhost','127.0.0.1','[::1]'].includes(hostname)&&['guest','user','admin'].includes(params.get('fixture')||'');
 return {mock,debug:mock&&params.get('debug')==='1'};
}
// Keep disclosure truthful across existing in-memory /admin navigation, which removes the query string.
let documentMode: ReviewMode | undefined;
export function browserReviewMode(): ReviewMode {
 if(!import.meta.env?.DEV || typeof window==='undefined') return {mock:false,debug:false};
 documentMode ??= reviewMode(true,window.location.hostname,window.location.search);
 return documentMode;
}
export const REVIEW_LABELS = {
 ru: { full:'Демонстрационные данные', short:'Демо', detail:'Пример без подключения к реальному аккаунту' },
 kk: { full:'Демонстрациялық деректер', short:'Демо', detail:'Нақты аккаунтқа қосылмаған мысал' },
 en: { full:'Demo data', short:'Demo', detail:'Example data, not connected to a real account' },
};
