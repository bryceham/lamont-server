import express from "express";
import pg from "pg";
import { query } from "./db";
import cors from "cors";
import { v4 as uuid } from 'uuid';
import {hash, compare} from 'bcrypt';

import cleanUpExpiredAuthTokens from "./bp/ExpiredAuthTokens";

const app = express();
const port = process.env.PORT || 3000;
const corsOrigin = process.env.CORS_ORIGIN || 'https://lamont.app';

app.use(express.json());
app.use(cors({
  origin: corsOrigin,
}))
app.disable('x-powered-by')
console.log(`Lamont server, using CORS policy ${corsOrigin}`);

setInterval(async () => {
  const start = Date.now();
  console.log('Running hourly background processes');
  console.log('Cleaning up expired authtokens...');
  const expiredTokens = await cleanUpExpiredAuthTokens();
  console.log(`${expiredTokens} expired authtokens cleaned up`);
  const finish = Date.now();
  const time = finish - start;
  const now = new Date();
  console.log(`Hourly background processes completed in ${time}ms`);
  query(`INSERT INTO BackgroundProcessesLog (timestamp, time, records) VALUES ($1, $2, $3)`, [now, time, expiredTokens], async (error: any, results: pg.QueryResult) => {
    if (error) {
      throw error;
    }
  })
}, 1000 * 60 * 60)

// // custom 404
// app.use((req, res, next) => {
//   res.status(404).send({Status: 404, Data: 'Route not found.'})
// })

// // custom error handler
// app.use((err, req, res, next) => {
//   console.error(err.stack)
//   res.status(500).send({Status: 500, Data: 'Something went wrong.'})
// })

app.listen(port, () => {
  console.log(`Lamont server, listening at http://localhost:${port}`);
});

// const getData = (table: string) => {
//   return new Promise(function(resolve, reject) {
//     query(`SELECT * FROM ${table} ORDER BY id ASC`, (error: any, results: pg.QueryResult) => {
//       if (error) {
//         reject(error)
//       }
//       resolve({
//         items: results.rows,
//         fields: results.fields,
//         command: results.command,
//         rowCount: results.rowCount,
//       });
//     })
//   }) 
// }
app.get('/', (req: express.Request, res: express.Response) => {
  const data = req.query;
  const {table = 'messages'} = data;
  // getData(table.toString())
  // .then(response => {
  //   res.status(200).send(response);
  // })
  // .catch(error => {
  //   res.status(500).send(error);
  // })
})

app.post('/auth/register', (req: express.Request, res: express.Response) => {
  const {username, email, password, password2} = req.body;
  if (!password) return res.status(500).send({Status: 500, Message: 'No password received'});
  if (password !== password2) return res.status(500).send({Status: 500, Message: 'Passwords do not match'});
  query(`SELECT * FROM users WHERE email = $1`, [email], async (error: any, results: pg.QueryResult) => {
    if (error) {
      throw error;
    } else {
      if(results.rows.length > 0) {
        res.status(500).send({Status: 500, Message: 'A user is already registered with that email'});
      } else {
        const hashedPassword = await hash(password, 10);
        const userid = uuid();
        const now = new Date();
        query(`INSERT INTO users (userid, name, usertag, email, password, created) VALUES ($1, $2, $3, $4, $5, $6) RETURNING userid, name, usertag, email, created`, [userid, username, username, email, hashedPassword, now], async (error: any, results: pg.QueryResult) => {
          if (error) {
            throw error;
          }
          console.log(results.rows);
          const authToken = await createAuthToken(results.rows[0].userid);
          if (authToken === false) res.status(200).send({Status: 200, Message: 'User was successfully registered however there was an error generating auth token'});
          else res.status(200).send({
            Status: 200,
            Data: authToken
          });
        })
      }
    }
  })
})

app.post('/auth/login', async (req: express.Request, res: express.Response) => {
  const {email, password} = req.body;
  if (!password) res.status(500).send({Status: 500, Message: 'No password received'});
  else query(`SELECT password, userid FROM users WHERE email = $1`, [email], async (error: any, results: pg.QueryResult) => {
    if (error) {
      throw error;
    } else {
      if(results.rows.length > 0) {
        const result = await compare(password, results.rows[0].password);
        if (result === true) {
          const userid = results.rows[0].userid;
          const authToken = await createAuthToken(userid);
          if (authToken === false) res.status(500).send({Status: 500, Message: 'Error generating auth token'});
          else res.status(200).send({
            Status: 200,
            Data: authToken
          });
        } else {
          res.status(500).send({Status: 500, Message: 'Incorrect password'});
        }
      } else {
        res.status(500).send({Status: 500, Message: 'No user with that email'});
      }
    }
  })
})

app.post('/auth/validate', async (req: express.Request, res: express.Response) => {
  const {authtoken} = req.body;
  query(`SELECT * FROM authtokens WHERE tokenid = $1`, [authtoken], async (error: any, results: pg.QueryResult) => {
    if (error) {
      throw error;
    } else {
      if(results.rows.length > 0) {
        const userid = results.rows[0].userid;
        //TODO: return user record instead of just userid
        //TODO: update authtoken created date with current date time to indicate token is still in active use
        res.status(200).send({
          Status: 200,
          Data: {
            userid: userid,
          }
        });
      } else {
        res.status(500).send({Status: 500, Message: 'Your authtoken is invalid, please log in again.'});
      }
    }
  })
})

//TODO: eslint

function createAuthToken(userid: string): Promise<Boolean|String> {
  const authToken = uuid();
  const now = new Date();
  return new Promise((resolve, reject) => {
    query(`INSERT INTO authtokens (tokenid, userid, created) VALUES ($1, $2, $3) RETURNING tokenid`, [authToken, userid, now], (error: any, results: pg.QueryResult) => {
      if (error) {
        reject(error);
        throw error;
      }
      if (results.rows.length > 0) resolve(results.rows[0].tokenid);
      else resolve(false);
    });
  })
}
