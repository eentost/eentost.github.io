(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const stage = $("nativeViewerStage");
  if (!stage) return;
  const fileInput = $("nativeViewerFile");
  const prev = $("nativeViewerPrev");
  const next = $("nativeViewerNext");
  const pageInput = $("nativeViewerPage");
  const pagesLabel = $("nativeViewerPages");
  const zoomLabel = $("nativeViewerZoom");
  const status = $("nativeViewerStatus");
  const zoomOut = $("nativeViewerZoomOut");
  const zoomIn = $("nativeViewerZoomIn");
  const fit = $("nativeViewerFit");
  let session = 0, pageCount = 0, pageIndex = 0, zoom = 1, currentFile = "", fitMode = true;
  let imageUrl = null, busy = false, documentBlob = null, pageBlob = null;
  let generation = 0, currentPath = "", workerQueue = Promise.resolve();
  const serial = job => {
    const result = workerQueue.then(job);
    workerQueue = result.catch(()=>{});
    return result;
  };
  const saveDocument = $("nativeViewerSave"), savePage = $("nativeViewerSavePage");
  function setBusy(value){busy=value;updateControls();}
  function updateControls(){
    prev.disabled=busy||!session||pageIndex<=0;
    next.disabled=busy||!session||pageIndex>=pageCount-1;
    pageInput.disabled=busy||!session;
    zoomOut.disabled=busy||!session||zoom<=0.5;
    zoomIn.disabled=busy||!session||zoom>=2;
    fit.disabled=busy||!session;
    saveDocument.disabled=busy||!documentBlob;
    savePage.disabled=busy||!pageBlob;
    pageInput.value=String(pageIndex+1);
    pageInput.max=String(pageCount||1);
    pagesLabel.textContent=String(pageCount||"—");
    zoomLabel.textContent=Math.round(zoom*100)+"%";
  }
  function cleanSvg(source){
    const parsed=new DOMParser().parseFromString(source,"image/svg+xml");
    if(parsed.querySelector("parsererror") || parsed.doctype) throw new Error("렌더링 SVG를 읽을 수 없습니다.");
    const root=parsed.documentElement;
    if(root.localName!=="svg") throw new Error("SVG 루트 요소가 올바르지 않습니다.");
    for(const node of [...root.querySelectorAll("*")]){
      const tag=node.localName.toLowerCase();
      if(["script","foreignobject","iframe","object","embed","audio","video"].includes(tag)){node.remove();continue;}
      for(const attr of [...node.attributes]){
        const name=attr.name.toLowerCase(), value=attr.value.trim();
        if(name.startsWith("on")||name==="srcdoc"){node.removeAttribute(attr.name);continue;}
        if(["href","xlink:href"].includes(name) && value && !value.startsWith("#") && !value.startsWith("data:image/")){
          node.removeAttribute(attr.name);continue;
        }
        if(name==="style" && /url\s*\(\s*['"]?(?!#|data:image\/)/i.test(value)) node.removeAttribute(attr.name);
      }
    }
    for(const node of [...root.querySelectorAll("style")]){
      if(/@import|url\s*\(\s*['"]?(?!#|data:image\/)/i.test(node.textContent||"")) node.remove();
    }
    if(!root.getAttribute("viewBox") && (!root.getAttribute("width") || !root.getAttribute("height"))) {
      throw new Error("렌더링 SVG의 페이지 크기 정보가 없습니다.");
    }
    return new XMLSerializer().serializeToString(root);
  }
  function showSvg(safe){
    const blob=new Blob([safe],{type:"image/svg+xml"});
    const url=URL.createObjectURL(blob);
    const img=document.createElement("img");
    img.alt=currentPath+" · "+(pageIndex+1)+"페이지";
    if(imageUrl)URL.revokeObjectURL(imageUrl);
    imageUrl=url;
    img.onerror=()=>{
      if(imageUrl!==url)return;
      URL.revokeObjectURL(url);imageUrl=null;pageBlob=null;
      status.textContent="페이지 이미지를 표시하지 못했습니다.";updateControls();
    };
    pageBlob=blob;
    img.src=url;
    stage.replaceChildren(img);
    applyZoom();
  }
  function clearDocument(message){
    if(imageUrl)URL.revokeObjectURL(imageUrl);
    imageUrl=null;session=0;pageCount=0;pageIndex=0;currentFile="";currentPath="";
    documentBlob=null;pageBlob=null;
    const placeholder=document.createElement("div");
    placeholder.className="placeholder";placeholder.textContent=message;
    stage.replaceChildren(placeholder);
  }
  async function selectDocument(fileName,path,read,size=0,prefix="문서 열기 실패"){
    const selection=++generation;
    clearDocument("선택한 문서를 여는 중입니다.");
    setBusy(true);status.textContent=path+" · 문서를 여는 중…";
    try{
      if(!/\.(hwp|hwpx)$/i.test(fileName))throw new Error("HWP 또는 HWPX 파일만 열 수 있습니다.");
      if(size>50*1024*1024)throw new Error("파일당 50 MiB 제한을 초과했습니다.");
      const bytes=await read();
      if(selection!==generation)return;
      if(!bytes?.byteLength||bytes.byteLength>50*1024*1024)throw new Error("파일이 비어 있거나 50 MiB 제한을 초과했습니다.");
      const candidate=new Blob([bytes],{type:"application/octet-stream"});
      await serial(async()=>{
        if(selection!==generation)return;
        if(!window.doc2hwpxIeumOffice?.openViewer)throw new Error("뷰어 엔진이 아직 준비되지 않았습니다.");
        const reply=await window.doc2hwpxIeumOffice.openViewer(fileName,bytes);
        if(selection!==generation)return;
        const svg=cleanSvg(reply.svg);
        session=reply.session;pageCount=reply.pageCount;pageIndex=reply.pageIndex;
        currentFile=fileName;currentPath=path;fitMode=true;fitToWidth();showSvg(svg);
        documentBlob=candidate;
        status.textContent=currentPath+" · "+pageCount+"페이지 · 1페이지 표시 중";
      });
    }catch(error){
      if(selection===generation){
        clearDocument("선택한 문서를 열지 못했습니다.");
        status.textContent=prefix+": "+path+" · "+error.message;
      }
    }finally{if(selection===generation)setBusy(false);}
  }
  async function render(index){
    if(!session||busy)return;
    if(index<0||index>=pageCount){updateControls();return;}
    const selection=generation, active=session;
    setBusy(true);status.textContent=(index+1)+"페이지 렌더링 중…";
    try{
      const reply=await serial(()=>window.doc2hwpxIeumOffice.renderViewerPage(active,index));
      if(selection!==generation||reply.session!==active)return;
      const svg=cleanSvg(reply.svg);
      pageIndex=index;showSvg(svg);
      status.textContent=currentPath+" · "+pageCount+"페이지 · "+(pageIndex+1)+"페이지 표시 중";
    }catch(error){if(selection===generation)status.textContent="페이지 렌더링 실패: "+error.message;}
    finally{if(selection===generation)setBusy(false);}
  }
  fileInput.addEventListener("change",()=>openLocal(fileInput.files?.[0]));
  function download(blob,name){
    const url=URL.createObjectURL(blob), link=document.createElement("a");
    link.href=url;link.download=name;document.body.append(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),4000);
  }
  saveDocument.addEventListener("click",()=>{if(!busy&&documentBlob)download(documentBlob,currentFile);});
  savePage.addEventListener("click",async()=>{
    if(busy||!pageBlob)return;
    const selection=generation;
    const name=currentFile.replace(/\.(hwp|hwpx)$/i,"")+"-page-"+(pageIndex+1)+".png";
    const url=URL.createObjectURL(pageBlob);
    setBusy(true);
    try{
      const img=new Image();img.src=url;await img.decode();
      if(!img.naturalWidth||!img.naturalHeight)throw new Error("페이지 크기를 확인할 수 없습니다.");
      const scale=1800/Math.max(img.naturalWidth,img.naturalHeight);
      const canvas=document.createElement("canvas");
      canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));
      canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
      const ctx=canvas.getContext("2d");
      ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.drawImage(img,0,0,canvas.width,canvas.height);
      const png=await new Promise(resolve=>canvas.toBlob(resolve,"image/png"));
      if(!png)throw new Error("PNG를 생성하지 못했습니다.");
      if(selection===generation)download(png,name);
    }catch(error){if(selection===generation)status.textContent="페이지 저장 실패: "+error.message;}
    finally{URL.revokeObjectURL(url);if(selection===generation)setBusy(false);}
  });
  prev.addEventListener("click",()=>render(pageIndex-1));
  next.addEventListener("click",()=>render(pageIndex+1));
  pageInput.addEventListener("change",()=>{const n=Number(pageInput.value);if(Number.isInteger(n))render(n-1);});
  function applyZoom(){
    const img=stage.querySelector("img");
    if(img){img.style.width=Math.round(794*zoom)+"px";img.style.maxWidth=fitMode?"100%":"none";img.style.alignSelf="safe center";}
    updateControls();
  }
  function fitToWidth(){
    const css=getComputedStyle(stage);
    const available=Math.max(1,stage.clientWidth-parseFloat(css.paddingLeft)-parseFloat(css.paddingRight));
    zoom=Math.min(1.5,available/794);
    applyZoom();
  }
  zoomOut.addEventListener("click",()=>{fitMode=false;zoom=Math.max(.5,zoom-.1);applyZoom();});
  zoomIn.addEventListener("click",()=>{fitMode=false;zoom=Math.min(2,zoom+.1);applyZoom();});
  fit.addEventListener("click",()=>{fitMode=true;fitToWidth();});
  if(typeof ResizeObserver!=="undefined"){
    const resizeObserver=new ResizeObserver(()=>{if(fitMode&&session)fitToWidth();});
    resizeObserver.observe(stage);
  }
  window.addEventListener("doc2hwpx-open-viewer",async event=>{
    const detail=event.detail||{};
    if(detail.fileName&&detail.bytes){
      await selectDocument(detail.fileName,detail.fileName,()=>detail.bytes,detail.bytes.byteLength,"변환 결과 미리보기 실패");
    }
  });
  window.addEventListener("doc2hwpx-ieum-ready",()=>{if(!generation)status.textContent="뷰어 엔진 준비 완료 · HWP/HWPX 파일을 열 수 있습니다.";});

  // Only user-selected local files and folders are enabled on this public page.
  const localInput=$("nativeSourceLocal"), folderInput=$("nativeSourceFolder");
  const folderBox=$("nativeSourceFolderBox"), folderSelect=$("nativeSourceFolderSelect");
  let folderFiles=[];
  function openLocal(file){
    if(!file)return;
    return selectDocument(file.name,file.webkitRelativePath||file.name,()=>file.arrayBuffer(),file.size);
  }
  if(localInput)localInput.addEventListener("change",()=>openLocal(localInput.files?.[0]));
  if(folderInput)folderInput.addEventListener("change",()=>{
    ++generation;clearDocument("폴더에서 열 문서를 선택하세요.");setBusy(false);
    folderFiles=Array.from(folderInput.files||[]).filter(f=>/\.(hwp|hwpx)$/i.test(f.name));
    const prompt=document.createElement("option");prompt.textContent="열 문서 선택";prompt.value="";prompt.disabled=true;prompt.selected=true;folderSelect.replaceChildren(prompt);
    folderFiles.forEach((file,index)=>{
      const option=document.createElement("option");option.value=String(index);
      option.textContent=(file.webkitRelativePath||file.name)+" · "+(file.size/1048576).toFixed(2)+" MiB";
      folderSelect.appendChild(option);
    });
    folderBox.hidden=folderFiles.length===0;
    if(folderFiles.length){status.textContent="폴더에서 HWP/HWPX "+folderFiles.length+"개를 찾았습니다. 목록에서 열 문서를 선택하세요.";}
    else status.textContent="선택한 폴더에서 HWP/HWPX 파일을 찾지 못했습니다.";
  });
  if(folderSelect)folderSelect.addEventListener("change",()=>openLocal(folderFiles[Number(folderSelect.value)]));
  stage.addEventListener("dragover",event=>{event.preventDefault();stage.classList.add("drag-over");});
  stage.addEventListener("dragleave",()=>stage.classList.remove("drag-over"));
  stage.addEventListener("drop",event=>{
    event.preventDefault();stage.classList.remove("drag-over");
    const file=Array.from(event.dataTransfer?.files||[]).find(f=>/\.(hwp|hwpx)$/i.test(f.name));
    if(file)openLocal(file);else status.textContent="HWP 또는 HWPX 파일을 끌어 놓으세요.";
  });

  updateControls();
})();
