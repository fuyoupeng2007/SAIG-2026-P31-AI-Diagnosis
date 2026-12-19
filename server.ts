import express from 'express'
import { SpuDatabase } from './apps/api/src/core/db.ts'
const app=express()
const spuDb=new SpuDatabase(undefined,[])
app.use(express.json({limit:'128kb'}))
app.get('/',(_,res)=>res.sendFile('index.html',{root:process.cwd()}))
  // #31 ai_diagnoses
  app.get("/api/db/ai-diagnoses", (_req, res) =>
    res.json(spuDb.listDiagnoses()),
  );
  app.get("/api/db/ai-diagnoses/:id", (req, res) => {
    const item = spuDb.getDiagnosis(req.params.id);
    if (!item) {
      res.status(404).json({ error: "诊断记录不存在" });
      return;
    }
    res.json(item);
  });
  app.post("/api/db/ai-diagnoses", (req, res) => {
    const out = spuDb.createDiagnosis(req.body || {});
    if (out.error) {
      res.status(422).json(out);
      return;
    }
    res.status(201).json(out.data);
  });
  app.put("/api/db/ai-diagnoses/:id", (req, res) => {
    const out = spuDb.updateDiagnosis(req.params.id, req.body || {});
    if (out.notFound) {
      res.status(404).json({ error: "诊断记录不存在" });
      return;
    }
    if (out.error) {
      res.status(422).json(out);
      return;
    }
    res.json(out.data);
  });
  app.delete("/api/db/ai-diagnoses/:id", (req, res) => {
    if (!spuDb.deleteDiagnosis(req.params.id)) {
      res.status(404).json({ error: "诊断记录不存在" });
      return;
    }
    res.sendStatus(204);
  });


app.listen(18331,'127.0.0.1')
