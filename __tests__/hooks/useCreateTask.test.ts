import { act, renderHook } from '@testing-library/react-native';
import { createTask } from '../../src/services/taskService';
import { useCreateTask } from '../../src/hooks/useCreateTask';
import { Task } from '../../src/types';

// Se aísla taskService porque es una dependencia externa al hook.
// Evita que la prueba dependa de una API real o de ids generados con Date.now().
// Simula respuestas resueltas, pendientes o rechazadas de createTask.
jest.mock('../../src/services/taskService', () => ({
  createTask: jest.fn(),
}));

const mockCreateTask = createTask as jest.MockedFunction<typeof createTask>;
describe('useCreateTask', () => {
  beforeEach(() => {
    // Se limpia el mock para que cada prueba sea independiente de las llamadas anteriores.
    mockCreateTask.mockReset();
  });

  it('inicia sin tareas y con estado idle', async () => {
    const { result } = await renderHook(() => useCreateTask());
    expect(result.current.status).toBe('idle');
    expect(result.current.tasks).toEqual([]);
  });

  it('actualiza a loading y agrega la tarea cuando el servicio responde correctamente', async () => {
    const createdTask: Task = { id: '1', title: 'Preparar informe', status: 'pending' };
    let resolveTask!: (task: Task) => void;
    let submission!: Promise<void>;

    // Se simula una respuesta pendiente para aislar la asincronía del servicio.
    // Así se evita que una respuesta inmediata o una red real oculten el estado loading.
    // El comportamiento representado es una creación que todavía no ha terminado.
    mockCreateTask.mockImplementationOnce(
      () => new Promise<Task>((resolve) => {
        resolveTask = resolve;
      })
    );
    const { result } = await renderHook(() => useCreateTask());
    await act(async () => {
      submission = result.current.submit('Preparar informe');
    });

    expect(result.current.status).toBe('loading');
    expect(mockCreateTask).toHaveBeenCalledWith('Preparar informe');
    await act(async () => {
      resolveTask(createdTask);
      await submission;
    });

    expect(result.current.status).toBe('success');
    expect(result.current.tasks).toEqual([createdTask]);
  });

  it('actualiza a error y conserva la lista vacía cuando el servicio falla', async () => {
    // Se simula un rechazo del servicio para aislar un fallo externo.
    // Evita realizar una llamada de red y depender de su disponibilidad.
    // El comportamiento representado es un error al crear una tarea.
    mockCreateTask.mockRejectedValueOnce(new Error('Error de red'));
    const { result } = await renderHook(() => useCreateTask());

    await act(async () => {
      await result.current.submit('Tarea fallida');
    });

    expect(result.current.status).toBe('error');
    expect(result.current.tasks).toEqual([]);
  });

  it('elimina una tarea creada mediante el callback removeTask', async () => {
    const createdTask: Task = { id: '1', title: 'Eliminar después', status: 'pending' };
    // Se simula una creación exitosa para preparar el estado que removeTask debe limpiar.
    // Evita depender de la implementación real del servicio durante esta prueba de callback.
    // El comportamiento representado es una tarea ya creada que puede eliminarse localmente.
    mockCreateTask.mockResolvedValueOnce(createdTask);
    const { result } = await renderHook(() => useCreateTask());
    await act(async () => {
      await result.current.submit('Eliminar después');
    });

    await act(() => {
      result.current.removeTask('1');
    });

    expect(result.current.tasks).toEqual([]);
  });
});
