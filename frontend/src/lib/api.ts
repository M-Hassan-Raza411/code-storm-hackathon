const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? 'https://codestorm-backend.vercel.app').replace(/\/$/, '')
let accessToken: string | null = null
export function setApiAccessToken(token: string | null) { accessToken = token }
type ApiSuccess<T> = { success: true; data: T }
type ApiFailure = { success: false; error?: { code?: string; message?: string } }
export type ApiReport = {
  id: string; type: 'waterlogging'|'water_shortage'|'drain_blockage'|'pipe_leak'|'open_manhole'; area: string; description: string; latitude: number; longitude: number
  severity: 'low'|'medium'|'high'; status: 'submitted'|'under_review'|'verified'|'resolved'|'rejected'; source: 'community'|'admin'|'demo'; created_at: string; updated_at: string
  verified_at?: string|null; resolved_at?: string|null; ai_category?: string|null; ai_summary?: string|null; ai_confidence?: number|null; urgency_score?: number|null; water_depth?: 'ankle'|'knee'|'submerged'|null
  upvote_count?: number; duplicate_of?: string|null; ai_flag?: 'spam'|'irrelevant'|'possible_duplicate'|null; moderation_note?: string|null
  history?: Array<{id:string;from_status:string|null;to_status:string;note?:string|null;created_at:string}>
  confirmations?: {still_flooded:number;receding:number;clear:number;total:number;last_checked_at:string|null}
  media?: Array<{id:string;mime_type:string;byte_size:number;photo_stage?:string;signed_url?:string|null}>
}
export type WaterCondition = 'still_flooded'|'receding'|'clear'
export type WaterConfirmations = {still_flooded:number;receding:number;clear:number;total:number;last_checked_at:string|null}
export async function confirmWaterCondition(id:string,voterKey:string,condition:WaterCondition){return apiRequest<{confirmations:WaterConfirmations;your_condition:WaterCondition}>(`/api/reports/${id}/confirm`,{method:'POST',body:JSON.stringify({voter_key:voterKey,condition})})}
export type ApiComment = { id:string; report_id:string; author_name:string; body:string; created_at:string }
export type NewReport = { type:ApiReport['type']; area:string; description:string; latitude:number; longitude:number; severity:ApiReport['severity']; water_depth?:'ankle'|'knee'|'submerged'; photo?:{fileName:string;mimeType:'image/jpeg'|'image/png'|'image/webp';base64Data:string} }
export async function apiRequest<T>(path:string,options:RequestInit={}):Promise<T>{
 const response=await fetch(`${API_BASE_URL}${path}`,{...options,headers:{Accept:'application/json',...(options.body?{'Content-Type':'application/json'}:{}),...(accessToken?{Authorization:`Bearer ${accessToken}`}:{ }),...options.headers}})
 let payload:ApiSuccess<T>|ApiFailure
 try{payload=await response.json() as ApiSuccess<T>|ApiFailure}catch{throw new Error(`The report service returned an unreadable response (${response.status}).`)}
 if(!response.ok||!payload.success){const message='error'in payload?payload.error?.message:undefined;throw new Error(message||`Report service request failed (${response.status}).`)}
 return payload.data
}
export async function listReports(signal?:AbortSignal):Promise<ApiReport[]>{const data=await apiRequest<{reports:ApiReport[]}>('/api/reports',{signal});return data.reports??[]}
export async function createReport(input:NewReport):Promise<{report:ApiReport;photoUploadError?:boolean}>{return apiRequest('/api/reports',{method:'POST',body:JSON.stringify(input)})}
export async function voteForReport(id:string,voterKey:string){return apiRequest<{upvote_count:number}>(`/api/reports/${id}/vote`,{method:'POST',body:JSON.stringify({voter_key:voterKey})})}
export async function listReportComments(id:string):Promise<ApiComment[]>{const data=await apiRequest<{comments:ApiComment[]}>(`/api/reports/${id}/comments`);return data.comments??[]}
export async function createReportComment(id:string,body:string):Promise<ApiComment>{const data=await apiRequest<{comment:ApiComment}>(`/api/reports/${id}/comments`,{method:'POST',body:JSON.stringify({body})});return data.comment}
export async function createTankerRequest(input:{requester_name:string;phone:string;neighborhood:string;latitude?:number;longitude?:number;group_code?:string;capacity_gallons:1000|2000;group_order:boolean;group_size:number}){return apiRequest<{request:any}>('/api/reports/tankers',{method:'POST',body:JSON.stringify(input)})}
export async function listTankerRequests(){return apiRequest<{requests:any[]}>('/api/reports/tankers')}
export async function uploadFixProof(id:string,photo:NonNullable<NewReport['photo']>){return apiRequest<{media:any}>(`/api/reports/${id}/proof`,{method:'POST',body:JSON.stringify({photo})})}
