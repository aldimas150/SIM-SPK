import 'dotenv/config';import mysql from 'mysql2/promise';
export const options={host:process.env.DB_HOST||'127.0.0.1',port:Number(process.env.DB_PORT||3306),user:process.env.DB_USER||'root',password:process.env.DB_PASSWORD||'',database:process.env.DB_NAME||'monitoring_spk',dateStrings:true};
export const db=mysql.createPool(options);export const q=async(sql,args=[],c=db)=>(await c.query(sql,args))[0];
export async function tx(fn){const c=await db.getConnection();try{await c.beginTransaction();const r=await fn(c);await c.commit();return r}catch(e){await c.rollback();throw e}finally{c.release()}}
