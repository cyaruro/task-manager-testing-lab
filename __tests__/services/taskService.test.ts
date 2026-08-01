import { http, HttpResponse } from 'msw';
import { server } from '../../src/mocks/server';
import { fetchTasks } from '../../src/services/taskService';

const API_URL = 'https://api.taskmanager.com';

describe('fetchTasks', () => {
  it('devuelve las tareas recibidas de la API', async () => {
    await expect(fetchTasks()).resolves.toEqual([
      { id: '1', title: 'Tarea existente', status: 'pending' },
      { id: '2', title: 'Otra tarea', status: 'completed' },
    ]);
  });

  it('lanza un error cuando la API responde con un estado no exitoso', async () => {
    // Se reemplaza sólo el handler de esta prueba para aislar una respuesta HTTP fallida.
    // Evita depender de un backend real o de que el handler exitoso global falle por casualidad.
    // Simula el error 500 que fetchTasks debe convertir en una excepción de dominio.
    server.use(http.get(`${API_URL}/tasks`, () => new HttpResponse(null, { status: 500 })));

    await expect(fetchTasks()).rejects.toThrow('Error al obtener las tareas');
  });
});
