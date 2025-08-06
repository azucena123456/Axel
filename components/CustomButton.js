// Axel/components/CustomButton.js
import React from 'react';
import { TouchableOpacity, Text, StyleSheet } from 'react-native';

/**
 * Componente de botón personalizado con estilos grandes y claros.
 * @param {object} props - Propiedades del componente.
 * @param {function} props.onPress - Función a ejecutar al presionar el botón.
 * @param {string} props.title - Texto del botón.
 * @param {object} [props.style] - Estilos adicionales para el botón.
 * @param {object} [props.textStyle] - Estilos adicionales para el texto del botón.
 * @param {boolean} [props.disabled=false] - Si el botón está deshabilitado.
 */
const CustomButton = ({ onPress, title, style, textStyle, disabled = false }) => {
  return (
    <TouchableOpacity
      style={[styles.button, style, disabled && styles.disabledButton]}
      onPress={onPress}
      disabled={disabled}
    >
      <Text style={[styles.buttonText, textStyle]}>{title}</Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    backgroundColor: '#4A90E2', // Azul primario
    paddingVertical: 15,
    paddingHorizontal: 30,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 10,
    minWidth: 150,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  buttonText: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  disabledButton: {
    backgroundColor: '#A0A0A0', // Color para botón deshabilitado
    opacity: 0.7,
  }
});

export default CustomButton;

