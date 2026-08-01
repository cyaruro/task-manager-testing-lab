import { fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useCreateTask } from '../../src/hooks/useCreateTask';
import { CreateTaskScreen } from '../../src/screens/CreateTaskScreen';
import { Task } from '../../src/types';

// Se aísla useCreateTask porque su operación asíncrona ya se prueba en la suite del hook.
// Evita duplicar llamadas al servicio y hace deterministas los estados visuales de la pantalla.
// Simula los estados idle, error y success que el hook entrega a la interfaz.
jest.mock('../../src/hooks/useCreateTask', () => ({
  useCreateTask: jest.fn(),
}));
const mockUseCreateTask = useCreateTask as jest.MockedFunction<typeof useCreateTask>;

// Los callbacks se sustituyen porque estas pruebas sólo validan la presentación de estados.
// Evita activar lógica del hook o del servicio al renderizar el formulario dentro de la pantalla.
// Simula las funciones submit y removeTask requeridas por la interfaz.
const createHookState = (
  status: ReturnType<typeof useCreateTask>['status'],
  tasks: Task[] = []
) => ({
  status,
  tasks,
  submit: jest.fn(),
  removeTask: jest.fn(),
});

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

const renderScreen = () =>
  render(
    <SafeAreaProvider initialMetrics={metrics}>
      <CreateTaskScreen />
    </SafeAreaProvider>
  );

describe('CreateTaskScreen', () => {
  beforeEach(() => {
    mockUseCreateTask.mockReset();
  });

  it('muestra el encabezado, el formulario y el estado vacío al iniciar', async () => {
    mockUseCreateTask.mockReturnValue(createHookState('idle'));
    await renderScreen();
    expect(screen.getByText('Nueva tarea')).toBeTruthy();
    expect(screen.getByTestId('input-titulo')).toBeTruthy();
    expect(screen.getByText('No hay tareas aún')).toBeTruthy();
  });

  it('muestra el mensaje visual de error cuando la creación falla', async () => {
    mockUseCreateTask.mockReturnValue(createHookState('error'));
    await renderScreen();
    expect(screen.getByText('Error al crear la tarea')).toBeTruthy();
  });

  it('oculta el mensaje de error cuando el estado vuelve a idle', async () => {
    mockUseCreateTask.mockReturnValue(createHookState('error'));
    const view = await renderScreen();
    expect(screen.getByText('Error al crear la tarea')).toBeTruthy();
    mockUseCreateTask.mockReturnValue(createHookState('idle'));
    await view.rerender(
      <SafeAreaProvider initialMetrics={metrics}>
        <CreateTaskScreen />
      </SafeAreaProvider>
    );

    expect(screen.queryByText('Error al crear la tarea')).toBeNull();
  });

  it('muestra la confirmación visual de éxito sin mostrar el error', async () => {
    mockUseCreateTask.mockReturnValue(createHookState('success'));
    await renderScreen();
    expect(screen.getByText('Tarea creada exitosamente')).toBeTruthy();
    expect(screen.queryByText('Error al crear la tarea')).toBeNull();
  });

  it('solicita eliminar la tarea al confirmar el diálogo', async () => {
    const task: Task = { id: 'task-1', title: 'Tarea para borrar', status: 'pending' };
    // Se aísla el callback para comprobar la intención de borrado sin mutar datos externos.
    // Evita que una implementación real del hook cambie la lista durante esta prueba visual.
    // Simula la función removeTask recibida desde el hook.
    const removeTask = jest.fn();
    mockUseCreateTask.mockReturnValue({
      ...createHookState('idle', [task]),
      removeTask,
    });
    await renderScreen();
    await fireEvent.press(screen.getByLabelText('Eliminar tarea Tarea para borrar'));
    await fireEvent.press(screen.getByLabelText('Confirmar eliminación'));
    expect(removeTask).toHaveBeenCalledWith('task-1');
  });
});
