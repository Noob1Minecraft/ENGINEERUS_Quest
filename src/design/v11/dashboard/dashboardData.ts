import { useEffect, useState } from 'react';
import type { ChatMessage, ChatSession } from '../../../types';
import { apiFetch } from '../../../utils/api';
import { activeChatStorageKey } from '../../../ai/chatWorkspace';
export type SavedChat = Omit<ChatSession, 'messages'>;
export type DashboardHistory = { ownerId: string | null; status: 'idle'|'loading'|'ready'|'error'; chats: SavedChat[]; attempt: string; previewStatus: 'idle'|'loading'|'ready'|'error' };
export const emptyHistory = (ownerId: string | null): DashboardHistory => ({ ownerId, status: ownerId ? 'loading':'idle', chats: [], attempt: '', previewStatus: 'idle' });
export function orderChats(chats: SavedChat[]): SavedChat[] { return [...chats].sort((a,b)=>(Date.parse(b.updatedAt)||0)-(Date.parse(a.updatedAt)||0)); }
export function latestAttempt(messages: ChatMessage[]): string { return [...messages].filter(message=>message.sender==='user').sort((a,b)=>(Date.parse(b.timestamp)||0)-(Date.parse(a.timestamp)||0))[0]?.text ?? ''; }
export function resumeChat(storage: Pick<Storage,'setItem'>, ownerId: string, chat: SavedChat, navigate: (tab:string,module?:string)=>void): boolean {
 try { storage.setItem(activeChatStorageKey(ownerId),chat.id); } catch { return false; }
 navigate('ai',chat.module); return true;
}
export function useDashboardHistory(ownerId: string | null) {
 const [history,setHistory] = useState<DashboardHistory>(()=>emptyHistory(ownerId)); const [revision,setRevision]=useState(0);
 useEffect(()=>{
  const controller = new AbortController(); let live = true; setHistory(emptyHistory(ownerId));
  if (!ownerId) return ()=>controller.abort();
  void apiFetch<{items:SavedChat[]}>('/api/chats?limit=20',{signal:controller.signal}).then(async response=>{
   if(!live)return; const chats=orderChats(response.items); setHistory({ownerId,status:'ready',chats,attempt:'',previewStatus:chats.length?'loading':'idle'});
   if(!chats[0])return;
   try { const messages=await apiFetch<{items:ChatMessage[]}>('/api/chats/'+encodeURIComponent(chats[0].id)+'/messages?limit=50',{signal:controller.signal});
    if(live)setHistory(previous=>({...previous,attempt:latestAttempt(messages.items),previewStatus:'ready'}));
   } catch {if(live)setHistory(previous=>({...previous,previewStatus:'error'}));}
  }).catch(()=>{if(live)setHistory({...emptyHistory(ownerId),status:'error'});});
  return ()=>{live=false;controller.abort();};
 },[ownerId,revision]);
 return { history: history.ownerId===ownerId?history:emptyHistory(ownerId), retry:()=>setRevision(value=>value+1) };
}
