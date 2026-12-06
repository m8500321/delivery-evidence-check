importScripts("vendor/sql-wasm.js", "exercise-data.js");
const sqlite=initSqlJs({locateFile:file=>new URL("vendor/"+file,self.location.href).href});

self.onmessage=async({data:query})=>{
  let db;
  try {
    const {fixture,expected}=self.reconcileLesson;
    const SQL=await sqlite;
    db=new SQL.Database();
    db.run(fixture);
    db.run("PRAGMA query_only = ON");
    const rows=[];
    let columns;
    for (const statement of db.iterateStatements(query)) {
      if (columns) throw new Error("введите один запрос");
      columns=statement.getColumnNames();
      while(statement.step()) {
        if (rows.length===30) throw new Error("результат содержит больше 30 строк");
        rows.push(statement.get());
      }
    }
    if (!columns) throw new Error("запрос не возвращает строки");
    const candidates=new Set(rows.map(row=>JSON.stringify(row)));
    const correct=expected.filter(row=>candidates.has(JSON.stringify(row))).length;
    self.postMessage({columns,rows,correct});
  } catch(error) {
    self.postMessage({error:error.message});
  } finally {
    if (db) db.close();
  }
};
