import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react-native';
import { TaskForm } from '../../src/components/TaskForm';

// Se aísla el callback recibido por props porque pertenece al consumidor del formulario.
// Evita ejecutar lógica de creación externa al componente durante una interacción de UI.
// Simula el manejador que recibirá el título enviado por la persona usuaria.
const createOnSubmitMock = () => jest.fn();

describe('TaskForm', () => {
  it('llama a onSubmit con el título ingresado al presionar "Guardar"', async () => {
    const mockOnSubmit = createOnSubmitMock();
    await render(<TaskForm onSubmit={mockOnSubmit} />);
    await fireEvent.changeText(screen.getByTestId('input-titulo'), 'Mi nueva tarea');
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar' }));
    expect(mockOnSubmit).toHaveBeenCalledWith('Mi nueva tarea');
  });

  it('no llama a onSubmit si el campo está vacío', async () => {
    const mockOnSubmit = createOnSubmitMock();
    await render(<TaskForm onSubmit={mockOnSubmit} />);
    await fireEvent.press(screen.getByText('Guardar'));
    expect(mockOnSubmit).not.toHaveBeenCalled();
  });
});
