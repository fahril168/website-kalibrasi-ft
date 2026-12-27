import { useState } from "react";
import { api } from "../api";

export default function SatisfactionModal({sourceType,sourceId,onClose}) {
 const [rating,setRating]=useState(5); const [comment,setComment]=useState(""); const [error,setError]=useState("");
 const submit=async()=>{try{await api.post("/dashboard/satisfaction",{rating,comment,source_type:sourceType,source_id:sourceId});onClose()}catch(e){setError(e.response?.data?.detail||"Gagal menyimpan penilaian")}};
 return <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4"><div className="w-full max-w-md rounded-card bg-surface p-5"><h2 className="font-headline text-title-lg">Beri Penilaian</h2><div className="mt-3 flex gap-2">{[1,2,3,4,5].map(n=><button key={n} onClick={()=>setRating(n)} className={n<=rating?"text-warning":"text-outline"}>★</button>)}</div><textarea className="mt-3 w-full rounded border p-2" value={comment} onChange={e=>setComment(e.target.value)} placeholder="Komentar"/>{error&&<p className="text-error">{error}</p>}<div className="mt-3 flex justify-end gap-2"><button onClick={onClose} className="rounded border px-3 py-2">Nanti</button><button onClick={submit} className="rounded bg-primary px-3 py-2 text-on-primary">Kirim</button></div></div></div>;
}
