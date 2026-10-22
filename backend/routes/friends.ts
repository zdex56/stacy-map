import express, {type Express,type Request,type Response,json, Router,NextFunction} from "express";
import UserMiddleware from "../middleware/UserMiddleware";
import pool from "../db";
import test from "node:test";

const router = Router()




router.post('/add',UserMiddleware, async(req:Request,res:Response) =>
{
try
{
let user_id = req.user.user_id
let {friend_id} = req.body


let check_already = await pool.query('select id,status from friends where requester_id = $1 and addressee_id = $2',[user_id,friend_id])
console.log('данные которые суем '+user_id,friend_id)

if (user_id === friend_id)
{
    return res.status(400).json({message:'нельзя самому себе'})
}

if (check_already.rows.length > 0)
{
    let status = check_already.rows[0].status
    
    if (status == 'accepted') return res.status(200).json({message:'вы уже друзья'})
    if (status == 'send') return res.status(200).json({message:'ты уже отправил заявку, дождись'})
    if (status == 'declined')
{
    let result = await pool.query('update friends set status = $1 where id = $2', ['send', check_already.rows[0].id])
    return res.status(200).json({message:'заявка отправлена'})
}
    
}

let check_id = await pool.query('select id,status from friends where requester_id = $1 and addressee_id = $2',[friend_id,user_id])

if (check_id.rows.length > 0)
{
    let status = check_id.rows[0].status

    if (status == 'accepted') return res.status(200).json({message:'вы уже друзья'})
    if (status == 'send' ) 
    {
    await pool.query('update friends set status = $2 where id = $1',[check_id.rows[0].id,'accepted'])
    return res.status(200).json({message:'у него тоже была заявка! теперь вы друзя'})
    }
if (status === 'declined')
{
    await pool.query(
        'update friends set status = $1, requester_id = $2, addressee_id = $3 where id = $4',
        ['send', user_id, friend_id, check_id.rows[0].id]
    )
    return res.status(200).json({message:'заявка отправлена'})
}
}


let result = await pool.query('insert into friends values (default,$1,$2,$3)',[user_id,friend_id,'send'])
res.status(200).json({message:'заявка отправлена'})
}   
catch(err)
{console.error(err)
            res.status(500).json({message:'ошибка на сервере'})
}
}
)










router.get('/get', UserMiddleware,async(req:Request,res:Response) => 
{
    try
    {
    let user_id = req.user.user_id

    const zaproz = `select f.id as request_id, u.user_id as friend_id, u.name, u.username, u.icon from friends f  
        join users u 
        on u.user_id  = case when f.requester_id = $1 then f.addressee_id else f.requester_id end
        where (f.requester_id =$1 or f.addressee_id =$1)`

    let accepted = await pool.query(`${zaproz} and f.status = $2`,[user_id,'accepted'])


    let send = await pool.query(`select f.id as request_id, u.user_id as friend_id, u.name, u.username, u.icon from friends f  
        join users u 
        on u.user_id  = case when f.requester_id = $1 then f.addressee_id else f.requester_id end
        where (f.requester_id =$1) and f.status = $2`,[user_id,'send'])

    let incoming = await pool.query(`select f.id as request_id, u.user_id as friend_id, u.name, u.username, u.icon from friends f 
join users u on u.user_id = f.requester_id 
where (f.addressee_id = $1) and f.status = $2`,[user_id,'send'])    
    res.status(200).json({friends:accepted.rows, send:send.rows,incoming:incoming.rows})
}
catch(err)
{console.error(err)
    res.status(500).json({message:'ошибка на сервере'})
}
}
)









router.delete('/delete', UserMiddleware, async(req:Request,res:Response) =>
    {
        try
        {
            let user_id = req.user.user_id
            let {request_id} = req.body
            
            let result = await pool.query('delete from friends where id = $1 and status = $2 and (requester_id = $3 or addressee_id = $3)',[request_id,'accepted',user_id])
            if (result.rowCount === 0)
                {
                    return res.status(400).json({message:'ошибка такой дружбы нету'})
                }
            res.status(200).json({message:'успешно удалено'})
        }
        catch(err)
        {
            console.log(err)
            res.status(500).json({message:'ошибка на сервере'})
        }
        
    }
)
router.delete('/cancel_send', UserMiddleware,async(req:Request,res:Response) =>
{
    try
    {
        let user_id = req.user.user_id
        let {request_id} = req.body

        let check = await pool.query('select * from friends where id = $1',[request_id])

        if (check.rows.length === 0) 
        {
        return res.status(200).json({message: 'уже отменено'})
        }
        if (check.rows[0].requester_id !== user_id) 
        {
            return res.status(403).json({message: 'это не ваша заявка'})
        }
await pool.query('delete from friends where id = $1', [request_id])
res.status(200).json({message: 'успешно отменено'})
    }
    catch(err)
    {
        console.log(err)
        res.status(500).json({message:'ошибка на сервере'})
    }
})

router.delete('/decline', UserMiddleware,async(req:Request,res:Response) =>
{
    try
    {
        let user_id = req.user.user_id
        let {request_id} = req.body

        let check = await pool.query('select * from friends where id = $1',[request_id])

        if (check.rows.length === 0) 
        {
        return res.status(200).json({message: 'уже отменено'})
        }
        if (check.rows[0].addressee_id !== user_id) 
        {
            return res.status(403).json({message: 'это не ваша заявка'})
        }
await pool.query('delete from friends where id = $1', [request_id])
res.status(200).json({message: 'успешно отменено'})
    }
    catch(err)
    {
        console.log(err)
        res.status(500).json({message:'ошибка на сервере'})
    }
})








router.post('/accept',UserMiddleware,async(req:Request,res:Response) =>
{
    try
    {
        let user_id = req.user.user_id
        let {request_id} = req.body
        let result = await pool.query('update friends set status = $2 where id = $1 and addressee_id = $3 and status = $4 returning id',[request_id,'accepted',user_id,'send'])

                if (result.rowCount === 0)
                {
                    return res.status(400).json({message:'заявка не найденаа'})
                }

        res.status(200).json({message:'теперь вы друзья :3'})



    }
    catch(err)
    {
        console.log(err)
        res.status(500).json({message:'ошибка на сервере'})
    }
}
)


router.post('/find',UserMiddleware,async(req:Request,res:Response) =>
{
    try
    {
        console.log('попытка')
        let user_id = req.user.user_id
        let {username,id_list} = req.body
        id_list.push(user_id)

        let result = await pool.query(
        'SELECT user_id, name, username, icon FROM users WHERE username ILIKE $1 and user_id <> ALL($2::int[])',[`${username}%`,id_list])
         res.status(200).json({finded:result.rows})
    }
    catch(err)
    {
        console.log(err)
         res.status(500).json({message:'ошибка на сервере'})
    }
}
)





export default router;


