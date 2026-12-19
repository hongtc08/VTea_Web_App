package com.kiemchung.vtea.application.service.impl;

import com.kiemchung.vtea.application.service.UserService;
import com.kiemchung.vtea.domain.dto.request.CreateUserRequest;
import com.kiemchung.vtea.domain.dto.response.UserResponse;
import com.kiemchung.vtea.domain.entity.Status;
import com.kiemchung.vtea.domain.entity.User;
import com.kiemchung.vtea.domain.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;

import java.util.List;
import java.util.stream.Collectors;

/**
 * Class thực thi các nghiệp vụ quản lý User.
 */
@Service
public class UserServiceImpl implements UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public UserServiceImpl(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public UserResponse createUser(CreateUserRequest request) {
        if (request == null) {
            throw new RuntimeException("Dữ liệu tài khoản không được để trống!");
        }
        if (request.getUsername() == null || request.getUsername().trim().isEmpty()) {
            throw new RuntimeException("Tên đăng nhập không được để trống!");
        }
        if (request.getPassword() == null || request.getPassword().trim().isEmpty()) {
            throw new RuntimeException("Mật khẩu không được để trống!");
        }
        if (request.getFullName() == null || request.getFullName().trim().isEmpty()) {
            throw new RuntimeException("Họ tên không được để trống!");
        }
        String cleanPhone = validatePhone(request.getPhone());
        if (request.getRole() == null) {
            throw new RuntimeException("Vai trò không được để trống!");
        }

        String cleanUsername = request.getUsername().trim();
        // Kiểm tra xem username đã tồn tại chưa
        if (userRepository.existsByUsername(cleanUsername)) {
            throw new RuntimeException("Tên đăng nhập đã tồn tại!");
        }

        // Tạo Entity mới
        User user = new User();
        user.setUsername(cleanUsername);
        // Băm mật khẩu trước khi lưu xuống database
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setFullName(request.getFullName().trim());
        user.setPhone(cleanPhone);
        user.setRole(request.getRole()); // STAFF hoặc ADMIN
        user.setStatus(Status.ACTIVE);
        user.setCreatedAt(LocalDateTime.now());
        user.setStartDate(LocalDateTime.now());

        // Lưu vào DB
        User savedUser = userRepository.save(user);

        // Chuyển sang DTO để trả về
        return mapToResponse(savedUser);
    }

    @Override
    public List<UserResponse> getAllUsers() {
        return userRepository.findAll().stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Override
    public UserResponse getUserById(Integer id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy tài khoản với ID: " + id));
        return mapToResponse(user);
    }

    @Override
    public UserResponse updateUser(Integer id, com.kiemchung.vtea.domain.dto.request.UpdateUserRequest request) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy tài khoản với ID: " + id));

        if (request != null) {
            if (request.getFullName() != null) {
                String cleanFullName = request.getFullName().trim();
                if (cleanFullName.isEmpty()) {
                    throw new RuntimeException("Họ tên không được để trống!");
                }
                user.setFullName(cleanFullName);
            }
            if (request.getPhone() != null) {
                user.setPhone(validatePhone(request.getPhone()));
            }
            if (request.getRole() != null) user.setRole(request.getRole());
            if (request.getStatus() != null) user.setStatus(request.getStatus());
        }

        return mapToResponse(userRepository.save(user));
    }

    /** Kiểm tra định dạng số điện thoại gồm đúng 10 chữ số. */
    private String validatePhone(String phone) {
        if (phone == null || !phone.trim().matches("^[0-9]{10}$")) {
            throw new RuntimeException("Số điện thoại phải bao gồm đúng 10 chữ số!");
        }
        return phone.trim();
    }

    @Override
    public void deleteUser(Integer id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy tài khoản với ID: " + id));

        // Soft Delete: Chuyển trạng thái sang DELETED thay vì xóa hẳn khỏi DB
        user.setStatus(Status.DELETED);
        userRepository.save(user);
    }

    private UserResponse mapToResponse(User user) {
        UserResponse response = new UserResponse();
        response.setUserId(user.getUserId());
        response.setUsername(user.getUsername());
        response.setFullName(user.getFullName());
        response.setPhone(user.getPhone());
        response.setRole(user.getRole());
        response.setStatus(user.getStatus());
        response.setCreatedAt(user.getCreatedAt());
        return response;
    }
}
