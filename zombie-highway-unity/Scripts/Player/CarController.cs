using UnityEngine;

public class CarController : MonoBehaviour
{
    [Header("Movement")]
    public float maxSpeed = 25f;
    public float acceleration = 12f;
    public float turnSpeed = 80f;
    public float brakeForce = 20f;

    [Header("Shooting")]
    public Transform firePoint;
    public GameObject bulletPrefab;
    public float fireRate = 0.25f;
    public float bulletSpeed = 40f;

    private Rigidbody rb;
    private float currentSpeed;
    private float nextFireTime;

    void Start()
    {
        rb = GetComponent<Rigidbody>();
        rb.centerOfMass = new Vector3(0, -0.5f, 0); // better stability
    }

    void Update()
    {
        HandleShooting();
    }

    void FixedUpdate()
    {
        HandleMovement();
    }

    void HandleMovement()
    {
        float vertical = Input.GetAxis("Vertical");
        float horizontal = Input.GetAxis("Horizontal");

        // Accelerate / Brake
        if (vertical > 0)
            currentSpeed = Mathf.MoveTowards(currentSpeed, maxSpeed, acceleration * Time.fixedDeltaTime);
        else if (vertical < 0)
            currentSpeed = Mathf.MoveTowards(currentSpeed, -maxSpeed * 0.4f, brakeForce * Time.fixedDeltaTime);
        else
            currentSpeed = Mathf.MoveTowards(currentSpeed, 0, 5f * Time.fixedDeltaTime);

        // Apply forward force
        Vector3 move = transform.forward * currentSpeed;
        rb.velocity = new Vector3(move.x, rb.velocity.y, move.z);

        // Steering
        if (Mathf.Abs(currentSpeed) > 1f)
        {
            float turn = horizontal * turnSpeed * Time.fixedDeltaTime * Mathf.Sign(currentSpeed);
            Quaternion turnRotation = Quaternion.Euler(0, turn, 0);
            rb.MoveRotation(rb.rotation * turnRotation);
        }
    }

    void HandleShooting()
    {
        if (Input.GetButton("Fire1") && Time.time >= nextFireTime)
        {
            nextFireTime = Time.time + fireRate;
            Shoot();
        }
    }

    void Shoot()
    {
        if (bulletPrefab == null || firePoint == null) return;

        GameObject bullet = Instantiate(bulletPrefab, firePoint.position, firePoint.rotation);
        Rigidbody bulletRb = bullet.GetComponent<Rigidbody>();
        if (bulletRb != null)
            bulletRb.velocity = firePoint.forward * bulletSpeed;

        Destroy(bullet, 3f);
    }
}
