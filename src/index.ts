import bodyParser from "body-parser";
import express from "express";
import pg from "pg";
import cors from "cors";
import { v4 as uuid } from 'uuid';
import {hash} from 'bcrypt';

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

app.post('/register', (req: express.Request, res: express.Response) => {
  const data = JSON.parse(req.body);
  console.log(data);
  const {username, email, password, password2} = data;
  if (!password) return res.status(500).send('No password received');
  if (password !== password2) return res.status(500).send('Passwords do not match');
  const hashedPassword = hash(password, 12);
  const userid = uuid();
  const now = Date.now();
  //TODO: check user isn't already registered
  pool.query(`INSERT INTO users (userid, name, usertag, email, password, created) VALUE (${userid}, ${username}, ${username}, ${email}, ${hashedPassword}, to_timestamp(${now} / 1000.0))`, (error: any, results: pg.QueryResult) => {
    if (error) {
      throw error;
    }
    res.status(200).send({
      userid: userid,
      usertag: username,
      email: email,
    })
  })
  // res.status(200).send({token: authToken});
})

app.post('/login', (req: express.Request, res: express.Response) => {
  const data = req.body;
  const {username, email, password} = data;
  // const password = req.body.password as string;
  if (!password) return res.status(500).send('No password received');
  const hashedPassword = hash(password, 10);
  //TODO: check username and password
  pool.query(`SELECT * FROM users WHERE `, (error: any, results: pg.QueryResult) => {
  })
  const authToken = uuid();
  const now = Date.now();
  pool.query(`INSERT INTO authtokens (token, userid, created) VALUE (${authToken}, '', ${now})`, (error: any, results: pg.QueryResult) => {
    if (error) {
      throw error;
    }
    // resolve({
    //   items: results.rows,
    //   fields: results.fields,
    //   command: results.command,
    //   rowCount: results.rowCount,
    // });
    res.status(200).send({
      username: username,
      email: email,
    })
  })
  res.status(200).send({token: authToken});
})
