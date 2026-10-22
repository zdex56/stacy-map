import React, { useEffect, useState } from 'react';
import styles from './Friends.module.css'
import type { Friends_User, User } from '../../interface/test';
import { URL } from '../../config';

// id заявки, id друга, его имя юз иконку

// const response = await fetch(`${URL}/users/myname`,
// {headers:{'Authorization': 'Bearer ' + localStorage.getItem('token')}})
// const data = await response.json() на будущее





function Friends()
{
let [friends,setFriends] = useState<Friends_User[]>([])
let [send,setSend] = useState<Friends_User[]>([])
let [incoming,setIncoming] = useState<Friends_User[]>([])

const [usernameFind,setUsernameFind] = useState('')
let [finded,setFinded] = useState<User[]>([])
let [message,setMessage] = useState('')



let load = async () =>
{
    let result = await fetch(`${URL}/friends/get`,
        {
            headers:{'Authorization': 'Bearer ' + localStorage.getItem('token')}
        }
    )
    let data = await result.json()
     setFriends(data.friends)
     setSend(data.send)
     setIncoming(data.incoming)

    console.log('подрузка успешн',data)

}
useEffect(()=>{
load()
},[])


async function findFriend() {
    let id_list: number[] = []
    friends.forEach(a=> id_list.push(a.friend_id))
    send.forEach(a=>id_list.push(a.friend_id))
    console.log(id_list)
    let result = await fetch(`${URL}/friends/find`,
        {
            headers:{
                'Authorization':'Bearer ' + localStorage.getItem('token'),
                'Content-Type':'application/json',
            },
            method: 'POST',
            body:JSON.stringify({username:usernameFind,id_list:id_list})
        } 
    )
    let data = await result.json()
    setFinded(data.finded)

}

async function addFriend(friend_id:number) {
    let result = await fetch(`${URL}/friends/add`,
        {
            headers:{'Authorization': 'Bearer ' + localStorage.getItem('token'),
                'Content-Type':'application/json',

            },
            method:'POST',
            body: JSON.stringify({friend_id:friend_id})
        }
    )
    let data = await result.json()
    setMessage(data.message)
    setFinded(finded.filter(a=>a.user_id !== friend_id))
    await load()
 
}



async function deleteFriend(request_id:number) {
        let result = await fetch(`${URL}/friends/delete`,
        {
            headers:{'Authorization': 'Bearer ' + localStorage.getItem('token'),'Content-Type':'application/json',},
            method:'DELETE',
            body: JSON.stringify({request_id:request_id})
        }
    )
    let data = await result.json()
    setMessage(data.message)
    await load()
}


async function acceptFriend(request_id:number) {
 let result = await fetch(`${URL}/friends/accept`,
    {
        headers: {'Authorization':'Bearer '+localStorage.getItem('token'),'Content-Type':'application/json'},
        method:'POST',
        body:JSON.stringify({request_id:request_id})
    }
)
let data = await result.json()
setMessage(data.message) 
load()   
}


async function cancelSend(request_id:number) {
    let result = await fetch(`${URL}/friends/cancel_send`,
        {
            headers: {'Authorization':'Bearer '+localStorage.getItem('token'),'Content-Type':'application/json',},
            method:'DELETE',
            body:JSON.stringify({request_id:request_id})
        }
    )
    let data = await result.json()
    setMessage(data.message)
    await load()
}
async function decline(request_id:number) {
        let result = await fetch(`${URL}/friends/decline`,
        {
            headers: {'Authorization':'Bearer '+localStorage.getItem('token'),'Content-Type':'application/json',},
            method:'DELETE',
            body:JSON.stringify({request_id:request_id})
        }
    )
    let data = await result.json()
    setMessage(data.message)
    await load()
}

type UserCardprop = 
{
    name:string,
    username:string,
    icon:string,
    children:React.ReactNode
}

// children:React.ReactNode
function UserCard({name,username,icon,children}:UserCardprop)
{
return (<div className={styles.UserCard}>
    <div className={styles.UserCard_ava}>
        <img className="Avatar"src={`http://localhost:3000/icon/${icon}`}/>
    </div>
    <div className={styles.UserCard_content}>
        <div className={styles.UserCard_div1}>{name}</div>
        <div className={styles.UserCard_div2}>@{username}</div>
        {children}
    </div>
</div>
)
}

async function handlechange(e:React.ChangeEvent<HTMLInputElement>)
{
setUsernameFind(e.target.value)
}

const [pageStatus,setPageStatus] = useState<'friends'| 'incoming'|'send'|'find'>('friends')
let content = null


if (pageStatus === 'friends') 
{
    if (friends.length === 0)
    {
        content = <h2>у вас нету друзей :c</h2>
    } 
    else
    {
    content = 
    <div className={styles.finded_divs}>
    {friends.map(a=>
    (
        <UserCard key={a.request_id} name={a.name} username={a.username} icon={a.icon} children={
            <button  className={styles.friend_button} onClick={()=>deleteFriend(a.request_id)}>удалить</button>
        }/>
    )
    )
    }
    </div>
}
}


if (pageStatus === 'incoming')
{
    if (incoming.length ===0)
    {
        content = <h2>вам ещё никто не отправил заявку</h2>
    }
    else
    {
    content = 
    
    <div className={styles.finded_divs}>
    {incoming.map(a=>
    (
        
        <UserCard key={a.request_id} name={a.name} username={a.username} icon={a.icon} children={
            <div>
                <button className={styles.friend_button} onClick={()=>acceptFriend(a.request_id)}>принять</button>
                <button className={styles.friend_button} onClick={()=>decline(a.request_id)}>отклонить</button>
            </div>
        }/>
    )
    )
}

</div>
    }

}
if (pageStatus === 'send')
{


if (send.length === 0)
{
    content = <h2>ты никому ещё не отправил заявку</h2>
}
else
{    content = 
    <div className={styles.finded_divs}>
       {send.map(a=><UserCard key={a.request_id} name={a.name} username={a.username} icon={a.icon} children={
        <button  className={styles.friend_button} onClick={() => cancelSend(a.request_id)}>отменить</button>
       }/>)}
    </div>
    
    }
}

if (pageStatus === 'find')
{
    content = 
    <div className={styles.find_div}>
        <div className={styles.input_div}>
            <input className={styles.input} type="text" value={usernameFind} onChange={handlechange}/>
            <button className={styles.friend_button} onClick={findFriend}>найти </button>
        </div>

        <div className={styles.finded_divs}>
        {finded.map(a=>(
        <UserCard key={a.user_id} name={a.name} username={a.username} icon={a.icon} children={
            <button  className={styles.friend_button} onClick={() => addFriend(a.user_id)}>добавить</button>
        }/>
        ))}


        </div>
    </div>
}



return(
    <div className={styles.main}>
        <div className={styles.div_header}>
            <button onClick={() =>{setPageStatus('friends')}} className={styles.header_button}>друзья</button>
            <button onClick={() =>{setPageStatus('incoming')}} className={styles.header_button}>входящие</button>
            <button onClick={() =>{setPageStatus('send')}} className={styles.header_button}>отправленные</button>
            <button onClick={() =>{setPageStatus('find')}} className={styles.header_button}>поиск</button>
        </div>
        
        <div className={styles.div_content}>
            {content}
        </div>
    </div>
)
}



export default Friends;