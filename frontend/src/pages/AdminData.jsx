import { useEffect, useState } from "react";
import { api } from "../api";
import { Card } from "../components/ui";

export default function AdminData({kind="study"}) {
 const [data,setData]=useState(null); const [error,setError]=useState("");
 useEffect(()=>{const url=kind==="master"?"/admin/master-data":kind==="audit"?"/admin/audit":kind==="settings"?"/admin/settings":"/admin/study-programs";api.get(url).then(({data})=>setData(data)).catch(e=>setError(e.response?.data?.detail||"Gagal memuat"));},[kind]);
 if(error)return <p className="text-error">{error}</p>; if(!data)return <p>Memuat…</p>;
 if(kind==="master")return <div className="space-y-3"><h1 className="font-headline text-headline-lg">Master Data</h1><Card><b>Kategori</b>{data.categories.map(x=><p key={x.id}>{x.name}</p>)}</Card><Card><b>Penulis</b>{data.authors.map(x=><p key={x.id}>{x.name}</p>)}</Card></div>;
 if(kind==="audit")return <div className="space-y-3"><h1 className="font-headline text-headline-lg">Audit Log</h1>{data.items.map(x=><Card key={x.id}><b>{x.action}</b><p>{x.entity_type}#{x.entity_id}</p></Card>)}</div>;
 if(kind==="settings")return <div className="space-y-3"><h1 className="font-headline text-headline-lg">Pengaturan Sistem</h1>{data.items.map(x=><Card key={x.id}><b>{x.key}</b><p>{x.value}</p></Card>)}</div>;
 return <div className="space-y-3"><h1 className="font-headline text-headline-lg">Program Studi</h1>{data.items.map(x=><Card key={x.id}>{x.name}</Card>)}</div>;
}
