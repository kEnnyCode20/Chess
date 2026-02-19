const boardDiv = document.getElementById("board");
const statusDiv = document.getElementById("status");

const WHITE = "white";
const BLACK = "black";

let turn = WHITE;
let selected = null;

let board = [];

function createBoard() {
  const back = ["r","n","b","q","k","b","n","r"];

  board = Array(8).fill().map(()=>Array(8).fill(null));

  for (let c=0;c<8;c++){
    board[1][c]={type:"p",color:BLACK};
    board[6][c]={type:"p",color:WHITE};
    board[0][c]={type:back[c],color:BLACK};
    board[7][c]={type:back[c],color:WHITE};
  }
}

function drawBoard() {
  boardDiv.innerHTML="";
  for(let r=0;r<8;r++){
    for(let c=0;c<8;c++){

      const sq=document.createElement("div");
      sq.className="square "+((r+c)%2?"dark":"light");

      if(selected && selected.r===r && selected.c===c)
        sq.classList.add("selected");

      sq.textContent=getSymbol(board[r][c]);
      sq.onclick=()=>clickSquare(r,c);
      boardDiv.appendChild(sq);
    }
  }
}

function getSymbol(p){
  if(!p) return "";
  const map={p:"♟",r:"♜",n:"♞",b:"♝",q:"♛",k:"♚"};
  let s=map[p.type];
  return p.color===WHITE ? s.toUpperCase() : s;
}

function clickSquare(r,c){

  if(turn===BLACK) return;

  if(!selected){
    if(board[r][c] && board[r][c].color===turn)
      selected={r,c};
  } else {

    if(makeMove(selected.r,selected.c,r,c)){
      turn=BLACK;
      selected=null;
      drawBoard();
      setTimeout(aiMove,300);
      return;
    }
    selected=null;
  }
  drawBoard();
}

function makeMove(fr,fc,tr,tc){

  if(!isValidMove(fr,fc,tr,tc)) return false;

  const piece=board[fr][fc];
  const captured=board[tr][tc];

  board[tr][tc]=piece;
  board[fr][fc]=null;

  if(isKingInCheck(turn)){
    board[fr][fc]=piece;
    board[tr][tc]=captured;
    return false;
  }

  // promotion
  if(piece.type==="p" && (tr===0||tr===7))
    piece.type="q";

  return true;
}

function isValidMove(fr,fc,tr,tc){

  if(fr===tr&&fc===tc) return false;
  if(tr<0||tr>7||tc<0||tc>7) return false;

  const p=board[fr][fc];
  if(!p || p.color!==turn) return false;

  const target=board[tr][tc];
  if(target && target.color===p.color) return false;

  const dr=tr-fr, dc=tc-fc;

  switch(p.type){

    case "p":{
      const dir=p.color===WHITE?-1:1;
      if(dc===0 && !target && dr===dir) return true;
      if(Math.abs(dc)===1 && target && dr===dir) return true;
      return false;
    }

    case "n":
      return (Math.abs(dr)===2&&Math.abs(dc)===1)||
             (Math.abs(dr)===1&&Math.abs(dc)===2);

    case "b":
      return clearPath(fr,fc,tr,tc) &&
             Math.abs(dr)===Math.abs(dc);

    case "r":
      return clearPath(fr,fc,tr,tc) &&
             (fr===tr||fc===tc);

    case "q":
      return clearPath(fr,fc,tr,tc) &&
             (fr===tr||fc===tc||Math.abs(dr)===Math.abs(dc));

    case "k":
      return Math.abs(dr)<=1 && Math.abs(dc)<=1;
  }
}

function clearPath(fr,fc,tr,tc){
  const rs=Math.sign(tr-fr);
  const cs=Math.sign(tc-fc);
  let r=fr+rs,c=fc+cs;
  while(r!==tr||c!==tc){
    if(board[r][c]) return false;
    r+=rs;c+=cs;
  }
  return true;
}

function isKingInCheck(color){

  let kr,kc;
  for(let r=0;r<8;r++)
    for(let c=0;c<8;c++)
      if(board[r][c] &&
         board[r][c].type==="k" &&
         board[r][c].color===color){
           kr=r;kc=c;
      }

  const enemy=color===WHITE?BLACK:WHITE;
  const save=turn;
  turn=enemy;

  for(let r=0;r<8;r++)
    for(let c=0;c<8;c++)
      if(board[r][c] && board[r][c].color===enemy)
        if(isValidMove(r,c,kr,kc)){
          turn=save;
          return true;
        }

  turn=save;
  return false;
}

function allMoves(color){
  const moves=[];
  const save=turn;
  turn=color;

  for(let fr=0;fr<8;fr++)
    for(let fc=0;fc<8;fc++)
      if(board[fr][fc] && board[fr][fc].color===color)
        for(let tr=0;tr<8;tr++)
          for(let tc=0;tc<8;tc++)
            if(isValidMove(fr,fc,tr,tc)){
              const a=board[fr][fc];
              const b=board[tr][tc];
              board[tr][tc]=a;
              board[fr][fc]=null;
              if(!isKingInCheck(color))
                moves.push([fr,fc,tr,tc]);
              board[fr][fc]=a;
              board[tr][tc]=b;
            }

  turn=save;
  return moves;
}

function evaluate(){
  const val={p:10,n:30,b:30,r:50,q:90,k:900};
  let score=0;
  for(let r=0;r<8;r++)
    for(let c=0;c<8;c++){
      const p=board[r][c];
      if(!p) continue;
      score+=p.color===BLACK?val[p.type]:-val[p.type];
    }
  return score;
}

function minimax(depth,maximizing){

  if(depth===0) return evaluate();

  const side=maximizing?BLACK:WHITE;
  const moves=allMoves(side);

  if(maximizing){
    let best=-Infinity;
    for(const m of moves){
      apply(m);
      best=Math.max(best,minimax(depth-1,false));
      undo(m);
    }
    return best;
  } else {
    let best=Infinity;
    for(const m of moves){
      apply(m);
      best=Math.min(best,minimax(depth-1,true));
      undo(m);
    }
    return best;
  }
}

function apply(m){
  m.captured=board[m[2]][m[3]];
  board[m[2]][m[3]]=board[m[0]][m[1]];
  board[m[0]][m[1]]=null;
}

function undo(m){
  board[m[0]][m[1]]=board[m[2]][m[3]];
  board[m[2]][m[3]]=m.captured;
}

function aiMove(){

  const moves=allMoves(BLACK);
  if(moves.length===0){
    endGame();
    return;
  }

  let bestScore=-Infinity;
  let bestMove=null;

  for(const m of moves){
    apply(m);
    const score=minimax(2,false);
    undo(m);
    if(score>bestScore){
      bestScore=score;
      bestMove=m;
    }
  }

  apply(bestMove);
  turn=WHITE;
  drawBoard();
  endGame();
}

function endGame(){

  if(isKingInCheck(turn) && allMoves(turn).length===0){
    statusDiv.textContent="CHECKMATE!";
  }
  else if(!isKingInCheck(turn) && allMoves(turn).length===0){
    statusDiv.textContent="STALEMATE!";
  }
  else if(isKingInCheck(turn)){
    statusDiv.textContent="CHECK!";
  }
  else statusDiv.textContent="";
}

createBoard();
drawBoard();