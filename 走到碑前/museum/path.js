"use strict";

// Shared floor graph in metres. Free-walking collision and guided walking sample
// the same walls, cases and open thresholds, including the original galleries.
window.MuseumPath = function createFloorGraph(isFloor, bounds, floorCuts, extraRects=[]) {
  const cell = 0.35;
  const x0 = Math.floor(bounds.left) - 2, z0 = Math.floor(bounds.back) - 2;
  const cols = Math.ceil((bounds.right - x0 + 2) / cell);
  const rows = Math.ceil((bounds.front - z0 + 2) / cell);
  const terrain = new Uint8Array(cols * rows);
  const checkedEdges = new Uint8Array(cols * rows);
  const openEdges = new Uint8Array(cols * rows);
  const reverseEdge = [1,0,3,2,7,6,5,4];
  const neighbors = [[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,-1],[-1,1],[1,1]];
  const point = id => ({x:x0 + (id % cols) * cell, z:z0 + Math.floor(id / cols) * cell});
  const distance = (a,b) => Math.hypot(a.x-b.x, a.z-b.z);
  const xCuts = new Set(floorCuts.x), zCuts = new Set(floorCuts.z);
  for (const rect of extraRects) {
    xCuts.add(rect.left).add(rect.right);
    zCuts.add(rect.back).add(rect.front);
  }
  const boundariesX = [...xCuts].sort((a,b) => a-b);
  const boundariesZ = [...zCuts].sort((a,b) => a-b);

  function crossings(from, to, cuts, result) {
    if (from === to) return;
    const min = Math.min(from,to), max = Math.max(from,to);
    let lo = 0, hi = cuts.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (cuts[mid] <= min) lo = mid + 1;
      else hi = mid;
    }
    for (let i=lo; i<cuts.length && cuts[i]<max; i++) {
      result.push((cuts[i]-from)/(to-from));
    }
  }
  function clear(a,b) {
    if (!isFloor(a.x,a.z) || !isFloor(b.x,b.z)) return false;
    const cuts = [1];
    crossings(a.x,b.x,boundariesX,cuts);
    crossings(a.z,b.z,boundariesZ,cuts);
    cuts.sort((a,b) => a-b);
    const dx=b.x-a.x, dz=b.z-a.z;
    const onFloor = t => isFloor(a.x+dx*t,a.z+dz*t);
    let previous=0;
    for (const t of cuts) {
      if (t<=previous) continue;
      if (!onFloor((previous+t)/2) || (t<1 && !onFloor(t))) return false;
      previous=t;
    }
    return true;
  }
  function gridEdgeOpen(a,b,index) {
    const bit=1<<index;
    if (!(checkedEdges[a]&bit)) {
      const opposite=1<<reverseEdge[index];
      checkedEdges[a]|=bit;
      checkedEdges[b]|=opposite;
      if (clear(point(a),point(b))) {
        openEdges[a]|=bit;
        openEdges[b]|=opposite;
      }
    }
    return Boolean(openEdges[a]&bit);
  }
  function walkable(ix,iz) {
    if(ix<0 || iz<0 || ix>=cols || iz>=rows) return false;
    const id=iz*cols+ix;
    if (!terrain[id]) terrain[id]=isFloor(x0+ix*cell,z0+iz*cell) ? 1 : 2;
    return terrain[id]===1;
  }
  function anchor(p) {
    const ix=Math.round((p.x-x0)/cell), iz=Math.round((p.z-z0)/cell);
    let best=-1, nearest=Infinity;
    for(let dz=-2;dz<=2;dz++) for(let dx=-2;dx<=2;dx++) {
      if(!walkable(ix+dx,iz+dz)) continue;
      const id=(iz+dz)*cols+ix+dx, q=point(id), d=distance(p,q);
      if(d<nearest && clear(p,q)){best=id;nearest=d;}
    }
    return best;
  }
  function route(start,goal) {
    if (!isFloor(goal.x,goal.z)) return [];
    if (clear(start,goal)) return [goal];
    const first=anchor(start), last=anchor(goal);
    if(first<0 || last<0) return [];
    const previous=new Map(), costs=new Map([[first,0]]), visited=new Set(), heap=[];
    const endX=last%cols,endZ=Math.floor(last/cols);
    function push(id,score) {
      let i=heap.length;
      while(i) {
        const parent=(i-1)>>1;
        if(heap[parent].score<=score) break;
        heap[i]=heap[parent]; i=parent;
      }
      heap[i]={id,score};
    }
    function pop() {
      const id=heap[0].id, tail=heap.pop();
      if(heap.length) {
        let i=0;
        while(i*2+1<heap.length) {
          let j=i*2+1;
          if(j+1<heap.length && heap[j+1].score<heap[j].score) j++;
          if(heap[j].score>=tail.score) break;
          heap[i]=heap[j]; i=j;
        }
        heap[i]=tail;
      }
      return id;
    }
    push(first,0);
    while(heap.length) {
      const id=pop();
      if(visited.has(id)) continue;
      if(id===last) break;
      visited.add(id);
      const ix=id%cols,iz=Math.floor(id/cols);
      for(let i=0;i<neighbors.length;i++) {
        const [dx,dz]=neighbors[i];
        const x=ix+dx,z=iz+dz,n=z*cols+x;
        if(!walkable(x,z) || visited.has(n)) continue;
        if(dx && dz && (!walkable(ix+dx,iz)||!walkable(ix,iz+dz))) continue;
        if(!gridEdgeOpen(id,n,i)) continue;
        const cost=costs.get(id)+(dx && dz ? Math.SQRT2 : 1);
        if(cost>=(costs.get(n)??Infinity)) continue;
        costs.set(n,cost); previous.set(n,id);
        const ex=Math.abs(x-endX),ez=Math.abs(z-endZ);
        push(n,cost+Math.max(ex,ez)+(Math.SQRT2-1)*Math.min(ex,ez));
      }
    }
    if(first!==last && !previous.has(last)) return [];
    const path=[goal];
    for(let node=last;node!==first;node=previous.get(node)) path.push(point(node));
    path.push(point(first)); path.reverse();
    const result=[];
    let from=start;
    for(let i=0;i<path.length;) {
      let j=i;
      while(j+1<path.length && clear(from,path[j+1])) j++;
      result.push(path[j]); from=path[j]; i=j+1;
    }
    return result;
  }
  return {route, clear};
};
