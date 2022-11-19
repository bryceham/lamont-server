import bodyParser from "body-parser";
import express from "express";
import pg from "pg";
import cors from "cors";
import { v4 as uuid } from 'uuid';

const pool = new pg.Pool();

const app = express();
const port = process.env.PORT || 3000;
const corsOrigin = process.env.CORS_ORIGIN || 'https://lamont.app';

app.use(bodyParser.json());
// app.use(bodyParser.raw({ type: "application/vnd.custom-type" }));
// app.use(bodyParser.text({ type: "text/html" }));
app.use(cors({
  origin: corsOrigin,
}))
console.log(`Lamont server, using CORS policy ${corsOrigin}`);

app.listen(port, () => {
  console.log(`Lamont server, listening at http://localhost:${port}`);
});

const getData = (table: string) => {
  return new Promise(function(resolve, reject) {
    pool.query(`SELECT * FROM ${table} ORDER BY id ASC`, (error: any, results: pg.QueryResult) => {
      if (error) {
        reject(error)
      }
      resolve({
        items: results.rows,
        fields: results.fields,
        command: results.command,
        rowCount: results.rowCount,
      });
    })
  }) 
}
app.get('/', (req: express.Request, res: express.Response) => {
  const data = req.query;
  const {table = 'messages'} = data;
  getData(table.toString())
  .then(response => {
    res.status(200).send(response);
  })
  .catch(error => {
    res.status(500).send(error);
  })
})

app.get('/login', (req: express.Request, res: express.Response) => {
  const data = req.query;
  const {username, password} = data;
  //TODO: check username and password
  const authToken = uuid();
  res.status(200).send({token: authToken});
})
