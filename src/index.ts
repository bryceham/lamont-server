import express from "express";
import pg from "pg";
import cors from "cors";
import { v4 as uuid } from 'uuid';
import {hash} from 'bcrypt';

const pool = new pg.Pool();

const app = express();
const port = process.env.PORT || 3000;
const corsOrigin = process.env.CORS_ORIGIN || 'https://lamont.app';

app.use(express.json());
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
  const data = req.body;
  const {username, email, password, password2} = data;
  if (!password) return res.status(500).send({Status: 500, Message: 'No password received'});
  if (password !== password2) return res.status(500).send({Status: 500, Message: 'Passwords do not match'});
  pool.query(`SELECT * FROM users WHERE email = $1`, [email], async (error: any, results: pg.QueryResult) => {
    if (error) {
      throw error;
    } else {
      if(results.rows.length > 0) {
        return res.status(500).send({Status: 500, Message: 'A user is already registered with that email'});
      } else {
        const hashedPassword = await hash(password, 12);
        const userid = uuid();
        const now = new Date()
        pool.query(`INSERT INTO users (userid, name, usertag, email, password, created) VALUES ($1, $2, $3, $4, $5, $6) RETURNING userid, name, usertag, email, password, created`, [userid, username, username, email, hashedPassword, now], (error: any, results: pg.QueryResult) => {
          if (error) {
            throw error;
          }
          console.log(results.rows);
          //TODO: create and send back an authtoken
          res.status(200).send({
            Status: 200,
            Data: results.rows[0]
          })
        })
      }
    }
  })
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
