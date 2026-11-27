/* ---- Fotos im Konto: Firebase-Speicher (Storage) kostet etwas, darum liegen die Fotos stark verkleinert direkt in der Datenbank
   (nutzer/{uid}/fotos/{id}, je ein Dokument mit dem Bild als Text). Fotos gibt es nur mit Anmeldung. ---- */
var IMGS=new Map(),IMG_WAIT=new Set(),IMG_BAD=new Set();
var NOIMG="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
var imgRedraw=0;
function blobSrc(id){
  /* kann schon beim ersten Zeichnen aufgerufen werden, bevor dieser Teil geladen ist */
  if(!IMGS)return "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
  id=String(id||"");
  if(IMGS.has(id))return IMGS.get(id);
  if(fbUser&&FB&&!IMG_WAIT.has(id)&&!IMG_BAD.has(id))imgLoad(id);
  return NOIMG;
}
async function imgLoad(id){
  IMG_WAIT.add(id);
  try{
    const snap=await FB.getDoc(FB.doc(FB.db,"nutzer",fbUser.uid,"fotos",id));
    if(snap.exists()&&typeof snap.data().d==="string"){IMGS.set(id,snap.data().d);imgRedrawSoon()}else IMG_BAD.add(id);
  }catch(e){}
  IMG_WAIT.delete(id);
}
/* Neu zeichnen, sobald Fotos da sind; geöffnete Lern-Fenster bekommen das Bild direkt */
function imgRedrawSoon(){clearTimeout(imgRedraw);imgRedraw=setTimeout(()=>{
  if(lzOpen&&lzView==="run")lzRender("[data-f]");
  if(qzOpen&&qzView!=="setup")qzRender('[data-f],[data-qz="stc"]');
  render();
},120)}
/* Bild verkleinern, bis es sicher in ein Datenbank-Dokument passt (unter ~700 KB als Text) */
async function imgPack(file){
  const bmp=await createImageBitmap(file);
  for(const [max,q] of [[1100,.72],[900,.65],[700,.6],[520,.55]]){
    const r=Math.min(1,max/Math.max(bmp.width,bmp.height)),c=document.createElement("canvas");
    c.width=Math.max(1,Math.round(bmp.width*r));c.height=Math.max(1,Math.round(bmp.height*r));
    c.getContext("2d").drawImage(bmp,0,0,c.width,c.height);
    const d=c.toDataURL("image/jpeg",q);
    if(d.length<700000)return d;
  }
  throw new Error("Das Foto ist zu gross.");
}
const fotoAssets={
  async upload(file){
    if(!fbUser||!FB)throw new Error("Für Fotos musst du angemeldet sein.");
    const d=await imgPack(file),id=[...crypto.getRandomValues(new Uint8Array(16))].map(b=>b.toString(16).padStart(2,"0")).join("");   /* 32 Hex-Zeichen wie bei den Claude-Fotos */
    await FB.setDoc(FB.doc(FB.db,"nutzer",fbUser.uid,"fotos",id),{d,t:Date.now()});
    IMGS.set(id,d);return {id};
  },
  async delete(id){
    if(!fbUser||!FB)return;
    try{await FB.deleteDoc(FB.doc(FB.db,"nutzer",fbUser.uid,"fotos",String(id)))}catch(e){}
    IMGS.delete(String(id));
  }
};
/* shrink() der Originalseite: hier wird nicht verkleinert, das macht imgPack beim Hochladen */
shrink=async f=>f;
function fotoGate(){assets=fbUser?fotoAssets:null;render()}
