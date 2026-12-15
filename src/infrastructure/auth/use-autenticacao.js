import { useContext } from 'react'
import { ContextoAutenticacao } from './contexto.js'

export function useAutenticacao() {
  const contexto = useContext(ContextoAutenticacao)
  if (!contexto) {
    throw new Error('useAutenticacao deve ser usado dentro de ProvedorAutenticacao')
  }
  return contexto
}
