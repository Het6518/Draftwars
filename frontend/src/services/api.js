import axios from 'axios';
import {io} from 'socket.io-client';
export const api=axios.create({baseURL:import.meta.env.VITE_API_URL||'/api',timeout:10000});
export const socket=io(import.meta.env.VITE_SOCKET_URL||undefined,{autoConnect:false});
