package com.example.acceso.producto;

import com.example.acceso.categoria.Categoria;
import com.example.acceso.categoria.CategoriaRepository;
import com.example.acceso.marca.Marca;
import com.example.acceso.marca.MarcaRepository;
import com.example.acceso.seguridad.Permisos;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.TestInstance;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.util.List;

import static org.hamcrest.Matchers.hasItem;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Los listados de productos mapean a {@code ProductoResponse} en el controller, fuera de la
 * transacción. Con {@code open-in-view=false} (perfil de test), {@code MarcaResponse.from} leía
 * {@code Marca.imagenes} sin sesión y respondía 500 si había productos con marca. Esta clase
 * siembra sus propios datos para no depender del orden de ejecución de otros tests.
 */
@SpringBootTest
@AutoConfigureMockMvc
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
@DisplayName("Productos - listados con marca que tiene imágenes")
class ProductoListadosIntegrationTest {

    @Autowired
    private MockMvc mvc;

    @Autowired
    private ProductoRepository productoRepository;

    @Autowired
    private CategoriaRepository categoriaRepository;

    @Autowired
    private MarcaRepository marcaRepository;

    @BeforeAll
    void sembrar() {
        Categoria categoria = categoriaRepository.save(Categoria.builder().nombre("Lazy Categoria").estado(1).build());
        Marca marca = marcaRepository.save(Marca.builder().nombre("Lazy Marca").estado(1)
                .imagenes(List.of("/uploads/marcas/lazy-a.png", "/uploads/marcas/lazy-b.png")).build());
        productoRepository.save(Producto.builder()
                .nombre("Lazy Zapatilla").precio(new BigDecimal("100")).stock(3).stockMinimo(1)
                .destacado(true).genero(Genero.HOMBRE).category(categoria).brand(marca).estado(1)
                .imagenes(List.of("/uploads/productos/lazy-1.png", "/uploads/productos/lazy-2.png"))
                .build());
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "/productos/api/listar",
            "/productos/api/listar?ordenado=true",
            "/productos/api/stock-bajo",
            "/productos/api/stock-disponible?minimo=0",
            "/productos/api/destacados"
    })
    @WithMockUser(authorities = Permisos.PRODUCTOS)
    void listadoIncluyeImagenesDeLaMarca(String url) throws Exception {
        mvc.perform(get(url))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[?(@.nombre == 'Lazy Zapatilla')].brand.imagenes[0]")
                        .value(hasItem("/uploads/marcas/lazy-a.png")));
    }
}
