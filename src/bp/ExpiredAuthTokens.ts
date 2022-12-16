import { query } from "../db";
import pg from 'pg';

export default function cleanUpExpiredAuthTokens(): Promise<Number> {
  let expiredTokens = 0;
  const expirationPeriod = 1000 * 60 * 60 * 24 * 7;
  const maxDate = Date.now() - expirationPeriod;
  return new Promise((resolve, reject) => {
    query(`SELECT * FROM authtokens`, [], (error: any, results: pg.QueryResult) => {
      //TODO: replace the checking with query of expired tokens, then count and then delete using same query
      if (error) {
        reject(error);
        throw error;
      }
      if (results.rows.length > 0){
        for (const authtoken of results.rows) {
          if (authtoken?.created > maxDate) {
            if (authtoken?.tokenid) query('DELETE FROM authtokens WHERE tokenid = &1', [authtoken.tokenid], (error: any) => {
              if (!error) expiredTokens += 1;
            })
          }
        }
        resolve(expiredTokens);
      }
      else resolve(expiredTokens);
    });
  })
}