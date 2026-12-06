(() => {
  const editor=document.getElementById("sql-editor");
  const run=document.getElementById("sql-run");
  const status=document.getElementById("sql-status");
  const result=document.getElementById("sql-result");
  const {starter,solution}=window.reconcileLesson;
  const workerUrl=new URL("exercise-worker.js",document.currentScript.src);
  editor.value=starter;
  document.getElementById("sql-answer").textContent=solution;
  document.getElementById("sql-reset").addEventListener("click",()=>{
    editor.value=starter;
    status.textContent="Шаблон восстановлен.";
    result.hidden=true;
    editor.focus();
  });

  function display(cols,rows) {
    const makeRow=(cells,tag)=>{
      const row=document.createElement("tr");
      for (const item of cells) {
        const cell=document.createElement(tag);
        if (tag==="th") cell.scope="col";
        cell.textContent=item===null ? "NULL" : String(item);
        row.append(cell);
      }
      return row;
    };
    result.querySelector("thead").replaceChildren(makeRow(cols,"th"));
    result.querySelector("tbody").replaceChildren(...rows.map(row=>makeRow(row,"td")));
    result.hidden=false;
  }

  run.addEventListener("click",()=>{
    if (!editor.value.trim()) {
      status.textContent="Введите запрос.";
      editor.focus();
      return;
    }
    const reset=document.getElementById("sql-reset");
    run.disabled=true;
    reset.disabled=true;
    result.hidden=true;
    status.textContent="Запускаем SQLite…";
    const worker=new Worker(workerUrl);
    function done(message) {
      clearTimeout(timer);
      worker.terminate();
      run.disabled=false;
      reset.disabled=false;
      status.textContent=message;
    }
    const timer=setTimeout(()=>done("Запрос превысил 12 секунд. Попробуйте более простой запрос."),12000);
    worker.addEventListener("message", ({data})=>{
      const {error,columns,rows,correct}=data;
      if (error) {
        done("Ошибка SQLite: "+error);
        return;
      }
      display(columns,rows);
      done(correct===8 && rows.length===8
        ? "Готово: 8 из 8 строк совпали."
        : "Совпало строк: "+correct+" из 8. Проверьте значения и порядок семи столбцов.");
    });
    worker.addEventListener("error",()=>done("Не удалось запустить SQLite. Перезагрузите страницу и попробуйте ещё раз."));
    worker.postMessage(editor.value);
  });
})();
